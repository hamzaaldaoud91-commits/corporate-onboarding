namespace CorporateOnboarding.Api.Interfaces;

public interface ITradeLicenceOcrService
{
    Task<TradeLicenceOcrResponse> ReadAsync(string fileName, byte[] content, CancellationToken cancellationToken = default);
}
