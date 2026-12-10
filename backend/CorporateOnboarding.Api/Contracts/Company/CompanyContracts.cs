namespace CorporateOnboarding.Api.Contracts.Company;

public sealed record SaveCompanyDetailsRequest(
    CompanyCategory? CompanyType,
    string Sector,
    string Industry,
    string StaffRange,
    string Emirate,
    string Branch,
    IReadOnlyList<string> Currencies);

public sealed record CompanyDetailsResponse(
    CompanyCategory? CompanyType,
    string? Sector,
    string? Industry,
    string? StaffRange,
    string? Emirate,
    string? Branch,
    IReadOnlyList<string> Currencies);
