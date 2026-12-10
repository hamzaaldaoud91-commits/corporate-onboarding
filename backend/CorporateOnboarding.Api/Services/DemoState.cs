namespace CorporateOnboarding.Api.Services;

public sealed class DemoState
{
    private int _failNextSubmission;

    public bool FailNextSubmission => Volatile.Read(ref _failNextSubmission) == 1;

    public void SetFailNextSubmission(bool enabled) => Interlocked.Exchange(ref _failNextSubmission, enabled ? 1 : 0);

    public bool TryConsumeSubmissionFailure() => Interlocked.Exchange(ref _failNextSubmission, 0) == 1;
}
