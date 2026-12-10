namespace CorporateOnboarding.Api.Contracts.Applications;

public sealed record UpdateLeadRequest(
    string CompanyName,
    string RepresentativeName,
    string Email,
    string Mobile,
    string? MobileVerificationToken,
    string? EmailVerificationToken) : ILeadFields;

public sealed class UpdateLeadRequestValidator : ValidatorBase<UpdateLeadRequest>
{
    public UpdateLeadRequestValidator()
    {
        Include(new LeadFieldsValidator());
    }
}
