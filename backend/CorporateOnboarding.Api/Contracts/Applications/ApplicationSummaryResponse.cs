namespace CorporateOnboarding.Api.Contracts.Applications;

public sealed record ApplicationSummaryResponse(
    Guid Id,
    string Reference,
    string CompanyName,
    DateTime CreatedAt,
    ApplicationStatus Status,
    int LastCompletedStep);

public sealed record ApplicationListQuery(ApplicationStatus? Status, string? Search);
