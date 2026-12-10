using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CorporateOnboarding.Api.Persistence.EntitiesConfigurations;

public class StakeholderConfiguration : IEntityTypeConfiguration<Stakeholder>
{
    public void Configure(EntityTypeBuilder<Stakeholder> builder)
    {
        builder.ToTable("Stakeholders");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.ApplicationId, x.SortOrder });

        builder.Property(x => x.Type).HasConversion<string>().HasMaxLength(20);
        builder.Property(x => x.Role).HasMaxLength(40).IsRequired();
        builder.Property(x => x.OwnershipPercentage).HasPrecision(5, 2);

        builder.Property(x => x.FullName).HasMaxLength(100);
        builder.Property(x => x.Nationality).HasMaxLength(2).IsFixedLength();
        builder.Property(x => x.PassportNumber).HasMaxLength(12);

        builder.Property(x => x.EntityName).HasMaxLength(150);
        builder.Property(x => x.CountryOfIncorporation).HasMaxLength(2).IsFixedLength();
        builder.Property(x => x.RegistrationNumber).HasMaxLength(30);

        builder.Property(x => x.UsTaxId).HasMaxLength(9);
        builder.Property(x => x.UsAddressLine).HasMaxLength(100);
        builder.Property(x => x.UsCity).HasMaxLength(50);
        builder.Property(x => x.UsState).HasMaxLength(2).IsFixedLength();
        builder.Property(x => x.UsZipCode).HasMaxLength(10);
    }
}
