using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace CorporateOnboarding.Api.Persistence;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)
{
    public const string ReferenceSequence = "ApplicationReferenceNumbers";

    public DbSet<OnboardingApplication> Applications => Set<OnboardingApplication>();
    public DbSet<Stakeholder> Stakeholders => Set<Stakeholder>();
    public DbSet<ApplicationDocument> Documents => Set<ApplicationDocument>();
    public DbSet<OtpChallenge> OtpChallenges => Set<OtpChallenge>();
    public DbSet<AuditEntry> AuditEntries => Set<AuditEntry>();
    public DbSet<LookupItem> LookupItems => Set<LookupItem>();
    public DbSet<DocumentRequirement> DocumentRequirements => Set<DocumentRequirement>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasSequence<long>(ReferenceSequence).StartsAt(1001).IncrementsBy(1);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
        configurationBuilder.Properties<DateTime?>().HaveConversion<UtcDateTimeConverter>();
    }

    private sealed class UtcDateTimeConverter() : ValueConverter<DateTime, DateTime>(
        value => value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc),
        value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
}
