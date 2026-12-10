namespace CorporateOnboarding.Api.Services;

public class SubmissionService(
    ApplicationDbContext db,
    DemoState demo,
    TimeProvider clock,
    ILogger<SubmissionService> logger) : ISubmissionService
{
    public async Task<Result<SubmissionResponse>> SubmitAsync(Guid id, SubmitApplicationRequest request, string? idempotencyKey, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(idempotencyKey) || idempotencyKey.Length > 100)
            return Result.Failure<SubmissionResponse>(SubmissionErrors.IdempotencyKeyMissing);

        var application = await db.Applications.FirstOrDefaultAsync(a => a.Id == id, cancellationToken);
        if (application is null)
            return Result.Failure<SubmissionResponse>(ApplicationErrors.NotFound);

        if (application.Status == ApplicationStatus.Submitted && application.SubmissionKey == idempotencyKey)
            return Result.Success(ToResponse(application));

        if (application.Status is not ApplicationStatus.Draft)
            return Result.Failure<SubmissionResponse>(SubmissionErrors.AlreadySubmitted);

        if (application.LastCompletedStep < WizardSteps.Documents)
            return Result.Failure<SubmissionResponse>(ApplicationErrors.StepNotAvailable);

        if (demo.TryConsumeSubmissionFailure())
        {
            logger.LogWarning("Demo: submission of {Reference} failed on purpose", application.Reference);
            return Result.Failure<SubmissionResponse>(SubmissionErrors.ServiceUnavailable);
        }

        var now = clock.GetUtcNow().UtcDateTime;
        application.Status = ApplicationStatus.Submitted;
        application.SubmittedAt = now;
        application.SubmissionKey = idempotencyKey;
        application.KfsAndTermsAccepted = request.KfsAndTermsAccepted;
        application.DeclarationAccepted = request.DeclarationAccepted;
        application.PromotionalConsent = request.PromotionalConsent;
        application.CompleteStep(WizardSteps.Review, now);
        await db.SaveChangesAsync(cancellationToken);

        logger.LogInformation("Application {Reference} submitted", application.Reference);
        return Result.Success(ToResponse(application));
    }

    private static SubmissionResponse ToResponse(OnboardingApplication application) =>
        new(application.Id, application.Reference, application.Status!.Value, application.SubmittedAt!.Value);
}
