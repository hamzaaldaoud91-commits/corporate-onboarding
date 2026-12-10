namespace CorporateOnboarding.Api.Interfaces;

public interface IAuditService
{
    Task LogAsync(AuditEventRequest request, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<AuditEntryResponse>> ListAsync(Guid? applicationId, int take, CancellationToken cancellationToken = default);
}
