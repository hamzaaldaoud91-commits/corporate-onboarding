namespace CorporateOnboarding.Api.Services;

public static class ApplicationGuard
{
    public static async Task<Result<OnboardingApplication>> LoadForStepAsync(
        this ApplicationDbContext db, Guid id, int step, CancellationToken cancellationToken)
    {
        var application = await db.Applications
            .Include(a => a.Stakeholders)
            .Include(a => a.Documents)
            .AsSplitQuery()
            .FirstOrDefaultAsync(a => a.Id == id, cancellationToken);

        if (application is null)
            return Result.Failure<OnboardingApplication>(ApplicationErrors.NotFound);

        if (application.Status is not (null or ApplicationStatus.Draft))
            return Result.Failure<OnboardingApplication>(ApplicationErrors.NotEditable);

        if (application.LastCompletedStep < step - 1)
            return Result.Failure<OnboardingApplication>(ApplicationErrors.StepNotAvailable);

        return Result.Success(application);
    }

    public static void CompleteStep(this OnboardingApplication application, int step, DateTime now)
    {
        application.LastCompletedStep = Math.Max(application.LastCompletedStep, step);
        application.UpdatedAt = now;
    }
}
