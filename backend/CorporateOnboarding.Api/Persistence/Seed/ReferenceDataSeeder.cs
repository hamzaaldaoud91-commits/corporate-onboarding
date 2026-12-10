namespace CorporateOnboarding.Api.Persistence.Seed;

public static class ReferenceDataSeeder
{
    public static async Task SeedAsync(ApplicationDbContext db, CancellationToken cancellationToken = default)
    {
        var lookups = await db.LookupItems.ToDictionaryAsync(x => (x.Type, x.Code), cancellationToken);
        foreach (var (type, options) in ReferenceData.Lookups())
        {
            for (var index = 0; index < options.Length; index++)
            {
                var option = options[index];
                if (!lookups.TryGetValue((type, option.Code), out var item))
                {
                    item = new LookupItem { Type = type, Code = option.Code };
                    db.LookupItems.Add(item);
                }

                item.NameEn = option.NameEn;
                item.NameAr = option.NameAr;
                item.ParentCode = option.ParentCode;
                item.SortOrder = index + 1;
            }
        }

        var requirements = await db.DocumentRequirements.ToDictionaryAsync(x => (x.Category, x.Code), cancellationToken);
        var order = 0;
        foreach (var seed in ReferenceData.DocumentRequirements)
        {
            if (!requirements.TryGetValue((seed.Category, seed.Code), out var requirement))
            {
                requirement = new DocumentRequirement { Category = seed.Category, Code = seed.Code };
                db.DocumentRequirements.Add(requirement);
            }

            requirement.NameEn = seed.NameEn;
            requirement.NameAr = seed.NameAr;
            requirement.AcceptedExtensions = seed.AcceptedExtensions;
            requirement.MaxSizeMb = seed.MaxSizeMb;
            requirement.SortOrder = ++order;
        }

        await db.SaveChangesAsync(cancellationToken);
    }
}
