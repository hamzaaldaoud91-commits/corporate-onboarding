namespace CorporateOnboarding.Api.Interfaces;

public interface IReferenceDataService
{
    Task<ReferenceDataResponse> GetAsync(CancellationToken cancellationToken = default);

    Task<bool> ExistsAsync(LookupType type, string? code, CancellationToken cancellationToken = default);

    Task<bool> BelongsToAsync(LookupType type, string? code, string? parentCode, CancellationToken cancellationToken = default);
}
