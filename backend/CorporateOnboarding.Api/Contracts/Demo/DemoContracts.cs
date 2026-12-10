namespace CorporateOnboarding.Api.Contracts.Demo;

public sealed record DemoStateResponse(
    bool FailNextSubmission,
    string? OtpCode,
    string UploadFailureKeyword,
    string SubmittedLicenceNumber,
    string DraftLicenceNumber);

public sealed record SetSubmissionFailureRequest(bool Enabled);
