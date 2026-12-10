namespace CorporateOnboarding.Api.Errors;

public static class SubmissionErrors
{
    public static readonly Error IdempotencyKeyMissing =
        new("Submission.IdempotencyKeyMissing", "The Idempotency-Key header is required.", StatusCodes.Status400BadRequest);

    public static readonly Error AlreadySubmitted =
        new("Submission.AlreadySubmitted", "This application has already been submitted.", StatusCodes.Status409Conflict);

    public static readonly Error ServiceUnavailable =
        new("Submission.ServiceUnavailable", "We couldn't submit your application right now. Please try again.", StatusCodes.Status503ServiceUnavailable);
}
