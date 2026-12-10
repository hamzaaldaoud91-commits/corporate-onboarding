namespace CorporateOnboarding.Api.Contracts.Applications;

public interface ILeadFields
{
    string CompanyName { get; }
    string RepresentativeName { get; }
    string Email { get; }

    string Mobile { get; }
}

public sealed class LeadFieldsValidator : ValidatorBase<ILeadFields>
{
    public LeadFieldsValidator()
    {
        RuleFor(x => x.CompanyName)
            .Must(ValidationRules.CompanyName.Allows).WithMessage(ValidationMessages.CompanyName);

        RuleFor(x => x.RepresentativeName)
            .Must(ValidationRules.PersonName.Allows).WithMessage(ValidationMessages.RepresentativeName);

        RuleFor(x => x.Email)
            .Must(ValidationRules.Email.Allows).WithMessage(ValidationMessages.BusinessEmail)
            .Must(ValidationRules.IsBusinessEmail).WithMessage(ValidationMessages.PersonalEmail);

        RuleFor(x => x.Mobile)
            .Must(ValidationRules.UaeMobile.Allows).WithMessage(ValidationMessages.Mobile);
    }
}
