using CorporateOnboarding.Api.Helpers;
using CorporateOnboarding.Api.Mapping;

namespace CorporateOnboarding.Api.Services;

public class DocumentService(
    ApplicationDbContext db,
    IFileStorage storage,
    ITradeLicenceOcrService ocr,
    IOptions<UploadSettings> uploads,
    IOptions<DemoSettings> demo,
    TimeProvider clock,
    ILogger<DocumentService> logger) : IDocumentService
{
    private static readonly string[] LicenceExtensions = [".pdf", ".jpg", ".jpeg", ".png"];

    public async Task<Result<TradeLicenceUploadResponse>> UploadTradeLicenceAsync(Guid applicationId, IFormFile? file, CancellationToken cancellationToken = default)
    {
        var loaded = await db.LoadForStepAsync(applicationId, WizardSteps.TradeLicence, cancellationToken);
        if (loaded.IsFailure)
            return Result.Failure<TradeLicenceUploadResponse>(loaded.Error);

        var checkedFile = await ReadAndCheckAsync(file, LicenceExtensions, uploads.Value.TradeLicenceMaxSizeMb, cancellationToken);
        if (checkedFile.IsFailure)
            return Result.Failure<TradeLicenceUploadResponse>(checkedFile.Error);

        var document = await StoreAsync(loaded.Value, DocumentTypes.TradeLicence, checkedFile.Value, cancellationToken);
        var read = await ocr.ReadAsync(checkedFile.Value.FileName, checkedFile.Value.Content, cancellationToken);

        return Result.Success(new TradeLicenceUploadResponse(document.ToResponse(), read));
    }

    public async Task<Result<DocumentResponse>> UploadAsync(Guid applicationId, string documentType, IFormFile? file, CancellationToken cancellationToken = default)
    {
        var loaded = await db.LoadForStepAsync(applicationId, WizardSteps.Documents, cancellationToken);
        if (loaded.IsFailure)
            return Result.Failure<DocumentResponse>(loaded.Error);

        var application = loaded.Value;
        var requirement = await db.DocumentRequirements.AsNoTracking()
            .FirstOrDefaultAsync(r => r.Category == application.CompanyCategory && r.Code == documentType, cancellationToken);
        if (requirement is null)
            return Result.Failure<DocumentResponse>(DocumentErrors.NotInChecklist);

        var checkedFile = await ReadAndCheckAsync(file, requirement.AcceptedExtensionList, requirement.MaxSizeMb, cancellationToken);
        if (checkedFile.IsFailure)
            return Result.Failure<DocumentResponse>(checkedFile.Error);

        var document = await StoreAsync(application, requirement.Code, checkedFile.Value, cancellationToken);
        return Result.Success(document.ToResponse());
    }

    public async Task<Result> RemoveAsync(Guid applicationId, string documentType, CancellationToken cancellationToken = default)
    {
        var loaded = await db.LoadForStepAsync(applicationId, WizardSteps.Documents, cancellationToken);
        if (loaded.IsFailure)
            return Result.Failure(loaded.Error);

        var application = loaded.Value;
        var document = application.Documents.FirstOrDefault(d => d.DocumentType == documentType && d.DocumentType != DocumentTypes.TradeLicence);
        if (document is null)
            return Result.Failure(DocumentErrors.NotFound);

        application.Documents.Remove(document);
        db.Documents.Remove(document);
        application.UpdatedAt = clock.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync(cancellationToken);
        await storage.DeleteAsync(document.StoragePath, cancellationToken);

        return Result.Success();
    }

    private async Task<Result<CheckedFile>> ReadAndCheckAsync(IFormFile? file, IReadOnlyCollection<string> accepted, int maxSizeMb, CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
            return Result.Failure<CheckedFile>(DocumentErrors.Empty);

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!accepted.Contains(extension))
            return Result.Failure<CheckedFile>(DocumentErrors.InvalidType(FileInspector.Describe(accepted)));

        if (file.Length > maxSizeMb * 1024L * 1024L)
            return Result.Failure<CheckedFile>(DocumentErrors.TooLarge(maxSizeMb));

        await using var stream = new MemoryStream();
        await file.CopyToAsync(stream, cancellationToken);
        var content = stream.ToArray();

        var kind = FileInspector.DetectKind(content);
        if (kind is null || kind != FileInspector.KindOfExtension(extension))
            return Result.Failure<CheckedFile>(DocumentErrors.ContentMismatch);

        var fileName = Path.GetFileName(file.FileName);
        if (fileName.Length > 255)
            fileName = fileName[^255..];

        var keyword = demo.Value.UploadFailureKeyword;
        if (demo.Value.Enabled && !string.IsNullOrEmpty(keyword) && fileName.Contains(keyword, StringComparison.OrdinalIgnoreCase))
        {
            logger.LogWarning("Demo: upload of {FileName} failed on purpose", fileName);
            return Result.Failure<CheckedFile>(DocumentErrors.UploadFailed);
        }

        return Result.Success(new CheckedFile(fileName, extension, FileInspector.ContentTypeOf(kind), content));
    }

    private async Task<ApplicationDocument> StoreAsync(OnboardingApplication application, string documentType, CheckedFile file, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var path = await storage.SaveAsync(application.Id, documentType, file.Extension, file.Content, cancellationToken);

        var document = application.Documents.FirstOrDefault(d => d.DocumentType == documentType);
        var replacedPath = document?.StoragePath;
        if (document is null)
        {
            document = new ApplicationDocument { Id = Guid.NewGuid(), ApplicationId = application.Id, DocumentType = documentType };
            application.Documents.Add(document);
            db.Documents.Add(document);
        }

        document.FileName = file.FileName;
        document.ContentType = file.ContentType;
        document.SizeBytes = file.Content.LongLength;
        document.StoragePath = path;
        document.UploadedAt = now;
        application.UpdatedAt = now;

        await db.SaveChangesAsync(cancellationToken);
        if (replacedPath is not null)
            await storage.DeleteAsync(replacedPath, cancellationToken);

        return document;
    }

    private sealed record CheckedFile(string FileName, string Extension, string ContentType, byte[] Content);
}
