namespace CorporateOnboarding.Api.Contracts.Applications;

public sealed record ApplicationResponse(
    Guid Id,
    string Reference,
    ApplicationStatus? Status,
    int LastCompletedStep,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    DateTime? SubmittedAt,
    LeadResponse Lead,
    TradeLicenceResponse TradeLicence,
    CompanyDetailsResponse Company,
    IReadOnlyList<StakeholderResponse> Stakeholders,
    IReadOnlyList<DocumentResponse> Documents,
    ConsentsResponse Consents);

public sealed record LeadResponse(
    string CompanyName,
    string RepresentativeName,
    string Email,
    string Mobile);
