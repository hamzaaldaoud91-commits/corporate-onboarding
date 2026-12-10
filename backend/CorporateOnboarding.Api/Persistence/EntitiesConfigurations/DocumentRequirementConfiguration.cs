using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CorporateOnboarding.Api.Persistence.EntitiesConfigurations;

public class DocumentRequirementConfiguration : IEntityTypeConfiguration<DocumentRequirement>
{
    public void Configure(EntityTypeBuilder<DocumentRequirement> builder)
    {
        builder.ToTable("DocumentRequirements");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.Category, x.Code }).IsUnique();

        builder.Property(x => x.Category).HasConversion<string>().HasMaxLength(20);
        builder.Property(x => x.Code).HasMaxLength(50).IsRequired();
        builder.Property(x => x.NameEn).HasMaxLength(150).IsRequired();
        builder.Property(x => x.NameAr).HasMaxLength(150).IsRequired();
        builder.Property(x => x.AcceptedExtensions).HasMaxLength(100).IsRequired();
        builder.Ignore(x => x.AcceptedExtensionList);
    }
}
