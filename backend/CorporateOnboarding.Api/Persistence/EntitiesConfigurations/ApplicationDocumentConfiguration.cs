using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CorporateOnboarding.Api.Persistence.EntitiesConfigurations;

public class ApplicationDocumentConfiguration : IEntityTypeConfiguration<ApplicationDocument>
{
    public void Configure(EntityTypeBuilder<ApplicationDocument> builder)
    {
        builder.ToTable("Documents");
        builder.HasKey(x => x.Id);

        builder.HasIndex(x => new { x.ApplicationId, x.DocumentType }).IsUnique();

        builder.Property(x => x.DocumentType).HasMaxLength(50).IsRequired();
        builder.Property(x => x.FileName).HasMaxLength(255).IsRequired();
        builder.Property(x => x.ContentType).HasMaxLength(100).IsRequired();
        builder.Property(x => x.StoragePath).HasMaxLength(400).IsRequired();
    }
}
