using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CorporateOnboarding.Api.Persistence.EntitiesConfigurations;

public class OtpChallengeConfiguration : IEntityTypeConfiguration<OtpChallenge>
{
    public void Configure(EntityTypeBuilder<OtpChallenge> builder)
    {
        builder.ToTable("OtpChallenges");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.Channel, x.Target, x.CreatedAt });
        builder.HasIndex(x => x.VerificationToken).IsUnique().HasFilter("[VerificationToken] IS NOT NULL");

        builder.Property(x => x.Channel).HasConversion<string>().HasMaxLength(10);
        builder.Property(x => x.Target).HasMaxLength(254).IsRequired();
        builder.Property(x => x.CodeHash).HasMaxLength(64).IsRequired();
        builder.Property(x => x.VerificationToken).HasMaxLength(64);
    }
}
