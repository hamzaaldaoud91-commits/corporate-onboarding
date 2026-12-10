namespace CorporateOnboarding.Api.Interfaces;

public interface IFileStorage
{
    Task<string> SaveAsync(Guid applicationId, string documentType, string extension, byte[] content, CancellationToken cancellationToken = default);

    Task DeleteAsync(string path, CancellationToken cancellationToken = default);

    Task DeleteAllAsync(CancellationToken cancellationToken = default);
}
