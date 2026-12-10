namespace CorporateOnboarding.Api.Contracts.Submission;

public sealed record SubmitApplicationRequest(
    bool KfsAndTermsAccepted,
    bool DeclarationAccepted,
    bool PromotionalConsent);

public sealed class SubmitApplicationRequestValidator : ValidatorBase<SubmitApplicationRequest>
{
    public SubmitApplicationRequestValidator()
    {
        RuleFor(x => x.KfsAndTermsAccepted).Equal(true).WithMessage(ValidationMessages.KfsAndTerms);
        RuleFor(x => x.DeclarationAccepted).Equal(true).WithMessage(ValidationMessages.Declaration);
    }
}

public sealed record SubmissionResponse(
    Guid ApplicationId,
    string Reference,
    ApplicationStatus Status,
    DateTime SubmittedAt);

public sealed record ConsentsResponse(
    bool KfsAndTermsAccepted,
    bool DeclarationAccepted,
    bool PromotionalConsent);
