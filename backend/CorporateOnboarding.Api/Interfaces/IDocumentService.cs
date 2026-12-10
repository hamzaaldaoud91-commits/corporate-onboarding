namespace CorporateOnboarding.Api.Interfaces;

public interface IDocumentService
{
    Task<Result<TradeLicenceUploadResponse>> UploadTradeLicenceAsync(Guid applicationId, IFormFile? file, CancellationToken cancellationToken = default);
    Task<Result<DocumentResponse>> UploadAsync(Guid applicationId, string documentType, IFormFile? file, CancellationToken cancellationToken = default);
    Task<Result> RemoveAsync(Guid applicationId, string documentType, CancellationToken cancellationToken = default);
}
