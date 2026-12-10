using CorporateOnboarding.Api.Persistence.Seed;

namespace CorporateOnboarding.Api.Services;

public class DemoService(
    ApplicationDbContext db,
    IFileStorage storage,
    DemoState state,
    IOptions<OtpSettings> otp,
    IOptions<DemoSettings> demo,
    TimeProvider clock) : IDemoService
{
    public DemoStateResponse GetState() => new(
        state.FailNextSubmission,
        otp.Value.DemoCode,
        demo.Value.UploadFailureKeyword,
        DemoData.SubmittedLicenceNumber,
        DemoData.DraftLicenceNumber);

    public DemoStateResponse SetSubmissionFailure(bool enabled)
    {
        state.SetFailNextSubmission(enabled);
        return GetState();
    }

    public async Task ResetAsync(CancellationToken cancellationToken = default)
    {
        db.Documents.RemoveRange(await db.Documents.ToListAsync(cancellationToken));
        db.Stakeholders.RemoveRange(await db.Stakeholders.ToListAsync(cancellationToken));
        db.Applications.RemoveRange(await db.Applications.ToListAsync(cancellationToken));
        db.OtpChallenges.RemoveRange(await db.OtpChallenges.ToListAsync(cancellationToken));
        db.AuditEntries.RemoveRange(await db.AuditEntries.ToListAsync(cancellationToken));
        await db.SaveChangesAsync(cancellationToken);

        await storage.DeleteAllAsync(cancellationToken);
        state.SetFailNextSubmission(false);

        if (demo.Value.SeedSampleApplications)
            await DemoData.SeedIfEmptyAsync(db, clock, cancellationToken);
    }
}
