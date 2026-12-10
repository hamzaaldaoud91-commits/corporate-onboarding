namespace CorporateOnboarding.Api.Contracts.Otp;

public sealed record SendOtpRequest(
    OtpChannel? Channel,
    string Target,
    string? MobileVerificationToken,
    Guid? ApplicationId);

public sealed class SendOtpRequestValidator : ValidatorBase<SendOtpRequest>
{
    public SendOtpRequestValidator()
    {
        RuleFor(x => x.Channel).NotNull().IsInEnum();

        When(x => x.Channel == OtpChannel.Mobile, () =>
            RuleFor(x => x.Target)
                .Must(ValidationRules.UaeMobile.Allows).WithMessage(ValidationMessages.Mobile));

        When(x => x.Channel == OtpChannel.Email, () =>
            RuleFor(x => x.Target)
                .Must(ValidationRules.Email.Allows).WithMessage(ValidationMessages.BusinessEmail)
                .Must(ValidationRules.IsBusinessEmail).WithMessage(ValidationMessages.PersonalEmail));
    }
}

public sealed record VerifyOtpRequest(Guid ChallengeId, string Code);

public sealed class VerifyOtpRequestValidator : ValidatorBase<VerifyOtpRequest>
{
    public VerifyOtpRequestValidator()
    {
        RuleFor(x => x.ChallengeId).NotEmpty();
        RuleFor(x => x.Code).Must(ValidationRules.OtpCode.Allows).WithMessage(ValidationMessages.OtpCode);
    }
}

public sealed record OtpChallengeResponse(
    Guid ChallengeId,
    OtpChannel Channel,
    string MaskedTarget,
    DateTime ExpiresAt,
    int ExpiresInSeconds,
    int ResendInSeconds,
    int MaxAttempts);

public sealed record OtpVerificationResponse(
    Guid ChallengeId,
    OtpChannel Channel,
    string VerificationToken);
