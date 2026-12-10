namespace CorporateOnboarding.Api.Interfaces;

public interface IDemoService
{
    DemoStateResponse GetState();
    DemoStateResponse SetSubmissionFailure(bool enabled);

    Task ResetAsync(CancellationToken cancellationToken = default);
}
