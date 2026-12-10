namespace CorporateOnboarding.Api.Contracts.ReferenceData;

public sealed record ReferenceDataResponse(
    IReadOnlyList<LookupOptionResponse> CompanyTypes,
    IReadOnlyList<LookupOptionResponse> LegalTypes,
    IReadOnlyList<LookupOptionResponse> Sectors,
    IReadOnlyList<LookupOptionResponse> Industries,
    IReadOnlyList<LookupOptionResponse> StaffRanges,
    IReadOnlyList<LookupOptionResponse> Emirates,
    IReadOnlyList<LookupOptionResponse> Branches,
    IReadOnlyList<LookupOptionResponse> Currencies,
    IReadOnlyList<LookupOptionResponse> Countries,
    IReadOnlyList<LookupOptionResponse> UsStates,
    IReadOnlyList<LookupOptionResponse> StakeholderRoles,
    IReadOnlyList<DocumentRequirementResponse> DocumentRequirements,
    int TradeLicenceMaxSizeMb);

public sealed record LookupOptionResponse(string Code, string NameEn, string NameAr, string? ParentCode);

public sealed record DocumentRequirementResponse(
    CompanyCategory Category,
    string Code,
    string NameEn,
    string NameAr,
    IReadOnlyList<string> AcceptedExtensions,
    int MaxSizeMb);
