using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CorporateOnboarding.Api.Persistence.EntitiesConfigurations;

public class OnboardingApplicationConfiguration : IEntityTypeConfiguration<OnboardingApplication>
{
    public void Configure(EntityTypeBuilder<OnboardingApplication> builder)
    {
        builder.ToTable("Applications");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Reference).HasMaxLength(20).IsRequired();
        builder.HasIndex(x => x.Reference).IsUnique();

        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
        builder.HasIndex(x => new { x.Status, x.CreatedAt });

        builder.Property(x => x.CompanyName).HasMaxLength(100).IsRequired();
        builder.Property(x => x.RepresentativeName).HasMaxLength(100).IsRequired();
        builder.Property(x => x.Email).HasMaxLength(254).IsRequired();
        builder.Property(x => x.Mobile).HasMaxLength(9).IsRequired();

        builder.Property(x => x.TradeLicenceNumber).HasMaxLength(20);
        builder.HasIndex(x => x.TradeLicenceNumber).IsUnique().HasFilter("[TradeLicenceNumber] IS NOT NULL");
        builder.Property(x => x.LegalType).HasMaxLength(40);

        builder.Property(x => x.CompanyCategory).HasConversion<string>().HasMaxLength(20);
        builder.Property(x => x.Sector).HasMaxLength(40);
        builder.Property(x => x.Industry).HasMaxLength(40);
        builder.Property(x => x.StaffRange).HasMaxLength(40);
        builder.Property(x => x.Emirate).HasMaxLength(40);
        builder.Property(x => x.Branch).HasMaxLength(40);
        builder.PrimitiveCollection(x => x.Currencies).HasMaxLength(400);

        builder.Property(x => x.SubmissionKey).HasMaxLength(100);

        builder.HasMany(x => x.Stakeholders).WithOne().HasForeignKey(x => x.ApplicationId).OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(x => x.Documents).WithOne().HasForeignKey(x => x.ApplicationId).OnDelete(DeleteBehavior.Cascade);
    }
}
