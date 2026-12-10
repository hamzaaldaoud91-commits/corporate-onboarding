using Microsoft.Extensions.Caching.Memory;

namespace CorporateOnboarding.Api.Services;

public class ReferenceDataService(ApplicationDbContext db, IMemoryCache cache, IOptions<UploadSettings> uploads) : IReferenceDataService
{
    private const string CacheKey = "reference-data";

    public async Task<ReferenceDataResponse> GetAsync(CancellationToken cancellationToken = default) =>
        (await GetSnapshotAsync(cancellationToken)).Response;

    public async Task<bool> ExistsAsync(LookupType type, string? code, CancellationToken cancellationToken = default) =>
        !string.IsNullOrWhiteSpace(code) && (await GetSnapshotAsync(cancellationToken)).Parents.ContainsKey((type, code.Trim()));

    public async Task<bool> BelongsToAsync(LookupType type, string? code, string? parentCode, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(parentCode))
            return false;

        var snapshot = await GetSnapshotAsync(cancellationToken);
        return snapshot.Parents.TryGetValue((type, code.Trim()), out var parent) && parent == parentCode.Trim();
    }

    private async Task<Snapshot> GetSnapshotAsync(CancellationToken cancellationToken)
    {
        if (cache.TryGetValue(CacheKey, out Snapshot? cached) && cached is not null)
            return cached;

        var items = await db.LookupItems.AsNoTracking().OrderBy(x => x.Type).ThenBy(x => x.SortOrder).ToListAsync(cancellationToken);
        var requirements = await db.DocumentRequirements.AsNoTracking().OrderBy(x => x.SortOrder).ToListAsync(cancellationToken);

        IReadOnlyList<LookupOptionResponse> Options(LookupType type) => items
            .Where(x => x.Type == type)
            .Select(x => new LookupOptionResponse(x.Code, x.NameEn, x.NameAr, x.ParentCode))
            .ToList();

        var response = new ReferenceDataResponse(
            Options(LookupType.CompanyType),
            Options(LookupType.LegalType),
            Options(LookupType.Sector),
            Options(LookupType.Industry),
            Options(LookupType.StaffRange),
            Options(LookupType.Emirate),
            Options(LookupType.Branch),
            Options(LookupType.Currency),
            Options(LookupType.Country),
            Options(LookupType.UsState),
            Options(LookupType.StakeholderRole),
            requirements
                .Select(r => new DocumentRequirementResponse(r.Category, r.Code, r.NameEn, r.NameAr, r.AcceptedExtensionList, r.MaxSizeMb))
                .ToList(),
            uploads.Value.TradeLicenceMaxSizeMb);

        var snapshot = new Snapshot(response, items.ToDictionary(x => (x.Type, x.Code), x => x.ParentCode));
        cache.Set(CacheKey, snapshot, TimeSpan.FromMinutes(30));
        return snapshot;
    }

    private sealed record Snapshot(ReferenceDataResponse Response, Dictionary<(LookupType Type, string Code), string?> Parents);
}
