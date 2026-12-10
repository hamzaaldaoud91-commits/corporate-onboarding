namespace CorporateOnboarding.Api.Interfaces;

public interface ISubmissionService
{
    Task<Result<SubmissionResponse>> SubmitAsync(Guid id, SubmitApplicationRequest request, string? idempotencyKey, CancellationToken cancellationToken = default);
}
