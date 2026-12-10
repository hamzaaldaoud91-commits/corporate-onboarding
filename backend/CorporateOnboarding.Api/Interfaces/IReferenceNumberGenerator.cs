namespace CorporateOnboarding.Api.Interfaces;

public interface IReferenceNumberGenerator
{
    Task<string> NextAsync(CancellationToken cancellationToken = default);
}
