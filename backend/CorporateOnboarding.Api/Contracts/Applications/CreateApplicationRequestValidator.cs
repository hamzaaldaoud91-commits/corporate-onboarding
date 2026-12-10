namespace CorporateOnboarding.Api.Contracts.Applications;

public sealed class CreateApplicationRequestValidator : ValidatorBase<CreateApplicationRequest>
{
    public CreateApplicationRequestValidator()
    {
        Include(new LeadFieldsValidator());

        RuleFor(x => x.MobileVerificationToken)
            .NotEmpty().WithMessage(ValidationMessages.MobileNotVerified);

        RuleFor(x => x.EmailVerificationToken)
            .NotEmpty().WithMessage(ValidationMessages.EmailNotVerified);
    }
}
