using CorporateOnboarding.Api.Mapping;

namespace CorporateOnboarding.Api.Services;

public class ApplicationService(
    ApplicationDbContext db,
    IOtpService otp,
    IReferenceNumberGenerator references,
    IFileStorage files,
    TimeProvider clock,
    ILogger<ApplicationService> logger) : IApplicationService
{
    private DateTime Now => clock.GetUtcNow().UtcDateTime;

    public async Task<IReadOnlyList<ApplicationSummaryResponse>> ListAsync(ApplicationListQuery query, CancellationToken cancellationToken = default)
    {
        var applications = db.Applications.AsNoTracking().Where(a => a.Status != null);

        if (query.Status is { } status)
            applications = applications.Where(a => a.Status == status);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            applications = applications.Where(a => a.CompanyName.Contains(term) || a.Reference.Contains(term));
        }

        return await applications
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => new ApplicationSummaryResponse(a.Id, a.Reference, a.CompanyName, a.CreatedAt, a.Status!.Value, a.LastCompletedStep))
            .ToListAsync(cancellationToken);
    }

    public async Task<Result<ApplicationResponse>> GetAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var application = await db.Applications
            .AsNoTracking()
            .Include(a => a.Stakeholders)
            .Include(a => a.Documents)
            .AsSplitQuery()
            .FirstOrDefaultAsync(a => a.Id == id, cancellationToken);

        return application is null
            ? Result.Failure<ApplicationResponse>(ApplicationErrors.NotFound)
            : Result.Success(application.ToResponse());
    }

    public async Task<Result<ApplicationResponse>> CreateAsync(CreateApplicationRequest request, CancellationToken cancellationToken = default)
    {
        var mobile = await otp.FindVerifiedAsync(OtpChannel.Mobile, request.Mobile, request.MobileVerificationToken, cancellationToken);
        if (mobile is null)
            return Result.Failure<ApplicationResponse>(ApplicationErrors.MobileNotVerified);

        var email = await otp.FindVerifiedAsync(OtpChannel.Email, request.Email, request.EmailVerificationToken, cancellationToken);
        if (email is null)
            return Result.Failure<ApplicationResponse>(ApplicationErrors.EmailNotVerified);

        var now = Now;
        var application = new OnboardingApplication
        {
            Id = Guid.NewGuid(),
            Reference = await references.NextAsync(cancellationToken),
            CreatedAt = now,
            MobileVerifiedAt = mobile.VerifiedAt!.Value,
            EmailVerifiedAt = email.VerifiedAt!.Value
        };
        ApplyLead(application, request);
        application.CompleteStep(WizardSteps.Lead, now);

        mobile.ConsumedAt = now;
        email.ConsumedAt = now;

        db.Applications.Add(application);
        await db.SaveChangesAsync(cancellationToken);

        logger.LogInformation("Application {Reference} created", application.Reference);
        return Result.Success(application.ToResponse());
    }

    public async Task<Result<ApplicationResponse>> UpdateLeadAsync(Guid id, UpdateLeadRequest request, CancellationToken cancellationToken = default)
    {
        var loaded = await db.LoadForStepAsync(id, WizardSteps.Lead, cancellationToken);
        if (loaded.IsFailure)
            return Result.Failure<ApplicationResponse>(loaded.Error);

        var application = loaded.Value;
        var now = Now;

        if (OtpService.Normalise(OtpChannel.Mobile, request.Mobile) != application.Mobile)
        {
            var mobile = await otp.FindVerifiedAsync(OtpChannel.Mobile, request.Mobile, request.MobileVerificationToken, cancellationToken);
            if (mobile is null)
                return Result.Failure<ApplicationResponse>(ApplicationErrors.MobileNotVerified);

            mobile.ConsumedAt = now;
            application.MobileVerifiedAt = mobile.VerifiedAt!.Value;
        }

        if (OtpService.Normalise(OtpChannel.Email, request.Email) != application.Email)
        {
            var email = await otp.FindVerifiedAsync(OtpChannel.Email, request.Email, request.EmailVerificationToken, cancellationToken);
            if (email is null)
                return Result.Failure<ApplicationResponse>(ApplicationErrors.EmailNotVerified);

            email.ConsumedAt = now;
            application.EmailVerifiedAt = email.VerifiedAt!.Value;
        }

        ApplyLead(application, request);
        application.CompleteStep(WizardSteps.Lead, now);
        await db.SaveChangesAsync(cancellationToken);

        return Result.Success(application.ToResponse());
    }

    public async Task<Result<ApplicationResponse>> SaveTradeLicenceAsync(Guid id, SaveTradeLicenceRequest request, CancellationToken cancellationToken = default)
    {
        var loaded = await db.LoadForStepAsync(id, WizardSteps.TradeLicence, cancellationToken);
        if (loaded.IsFailure)
            return Result.Failure<ApplicationResponse>(loaded.Error);

        var application = loaded.Value;
        if (application.Documents.All(d => d.DocumentType != DocumentTypes.TradeLicence))
            return Result.Failure<ApplicationResponse>(ApplicationErrors.LicenceFileMissing);

        var number = request.LicenceNumber.Trim().ToUpperInvariant();

        if (application.TradeLicenceNumber is not null && application.TradeLicenceNumber != number)
            return Result.Failure<ApplicationResponse>(ApplicationErrors.LicenceLocked);

        var duplicate = await FindDuplicateAsync(application.Id, number, cancellationToken);
        if (duplicate is not null)
            return Result.Failure<ApplicationResponse>(duplicate);

        application.TradeLicenceNumber = number;
        application.LegalType = request.LegalType.Trim();
        application.LicenceIssueDate = request.IssueDate;
        application.LicenceExpiryDate = request.ExpiryDate;
        application.CompleteStep(WizardSteps.TradeLicence, Now);

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            var race = await FindDuplicateAsync(application.Id, number, cancellationToken);
            if (race is null)
                throw;
            return Result.Failure<ApplicationResponse>(race);
        }

        return Result.Success(application.ToResponse());
    }

    public async Task<Result<ApplicationResponse>> SaveCompanyDetailsAsync(Guid id, SaveCompanyDetailsRequest request, CancellationToken cancellationToken = default)
    {
        var loaded = await db.LoadForStepAsync(id, WizardSteps.Company, cancellationToken);
        if (loaded.IsFailure)
            return Result.Failure<ApplicationResponse>(loaded.Error);

        var application = loaded.Value;
        var category = request.CompanyType!.Value;

        var removedFiles = new List<string>();
        if (application.CompanyCategory is { } previous && previous != category)
        {
            var kept = await db.DocumentRequirements
                .Where(r => r.Category == category)
                .Select(r => r.Code)
                .ToListAsync(cancellationToken);

            foreach (var document in application.Documents
                         .Where(d => d.DocumentType != DocumentTypes.TradeLicence && !kept.Contains(d.DocumentType))
                         .ToList())
            {
                removedFiles.Add(document.StoragePath);
                application.Documents.Remove(document);
                db.Documents.Remove(document);
            }
        }

        application.CompanyCategory = category;
        application.Sector = request.Sector.Trim();
        application.Industry = request.Industry.Trim();
        application.StaffRange = request.StaffRange.Trim();
        application.Emirate = request.Emirate.Trim();
        application.Branch = request.Branch.Trim();
        application.Currencies = request.Currencies.Select(c => c.Trim().ToUpperInvariant()).ToList();

        application.Status ??= ApplicationStatus.Draft;
        application.CompleteStep(WizardSteps.Company, Now);
        await db.SaveChangesAsync(cancellationToken);

        foreach (var path in removedFiles)
            await files.DeleteAsync(path, cancellationToken);

        return Result.Success(application.ToResponse());
    }

    public async Task<Result<ApplicationResponse>> SaveStakeholdersAsync(Guid id, SaveStakeholdersRequest request, CancellationToken cancellationToken = default)
    {
        var loaded = await db.LoadForStepAsync(id, WizardSteps.Stakeholders, cancellationToken);
        if (loaded.IsFailure)
            return Result.Failure<ApplicationResponse>(loaded.Error);

        var application = loaded.Value;
        var existing = application.Stakeholders.ToDictionary(s => s.Id);
        var kept = new HashSet<Guid>();

        for (var index = 0; index < request.Stakeholders.Count; index++)
        {
            var item = request.Stakeholders[index];
            if (item.Id is not { } stakeholderId || kept.Contains(stakeholderId) || !existing.TryGetValue(stakeholderId, out var stakeholder))
            {
                stakeholder = new Stakeholder { Id = Guid.NewGuid(), ApplicationId = application.Id };
                application.Stakeholders.Add(stakeholder);
                db.Stakeholders.Add(stakeholder);
            }

            item.ApplyTo(stakeholder, index + 1);
            kept.Add(stakeholder.Id);
        }

        foreach (var removed in application.Stakeholders.Where(s => !kept.Contains(s.Id)).ToList())
        {
            application.Stakeholders.Remove(removed);
            db.Stakeholders.Remove(removed);
        }

        application.CompleteStep(WizardSteps.Stakeholders, Now);
        await db.SaveChangesAsync(cancellationToken);

        return Result.Success(application.ToResponse());
    }

    public async Task<Result<ApplicationResponse>> CompleteDocumentsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var loaded = await db.LoadForStepAsync(id, WizardSteps.Documents, cancellationToken);
        if (loaded.IsFailure)
            return Result.Failure<ApplicationResponse>(loaded.Error);

        loaded.Value.CompleteStep(WizardSteps.Documents, Now);
        await db.SaveChangesAsync(cancellationToken);

        return Result.Success(loaded.Value.ToResponse());
    }

    private async Task<Error?> FindDuplicateAsync(Guid applicationId, string licenceNumber, CancellationToken cancellationToken)
    {
        var existing = await db.Applications
            .AsNoTracking()
            .Where(a => a.Id != applicationId && a.TradeLicenceNumber == licenceNumber)
            .Select(a => new { a.Id, a.Reference, a.Status })
            .FirstOrDefaultAsync(cancellationToken);

        return existing is null ? null : ApplicationErrors.DuplicateLicence(existing.Id, existing.Reference, existing.Status);
    }

    private static void ApplyLead(OnboardingApplication application, ILeadFields lead)
    {
        application.CompanyName = lead.CompanyName.Trim();
        application.RepresentativeName = lead.RepresentativeName.Trim();
        application.Email = OtpService.Normalise(OtpChannel.Email, lead.Email);
        application.Mobile = OtpService.Normalise(OtpChannel.Mobile, lead.Mobile);
    }
}
