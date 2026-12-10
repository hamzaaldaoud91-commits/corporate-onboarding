namespace CorporateOnboarding.Api.Contracts.Applications;

public sealed record CreateApplicationRequest(
    string CompanyName,
    string RepresentativeName,
    string Email,
    string Mobile,
    string MobileVerificationToken,
    string EmailVerificationToken) : ILeadFields;
