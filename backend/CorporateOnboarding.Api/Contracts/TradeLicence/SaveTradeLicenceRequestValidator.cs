namespace CorporateOnboarding.Api.Contracts.TradeLicence;

public sealed class SaveTradeLicenceRequestValidator : ValidatorBase<SaveTradeLicenceRequest>
{
    private static readonly DateOnly Earliest = new(1950, 1, 1);

    public SaveTradeLicenceRequestValidator(TimeProvider clock, IReferenceDataService referenceData)
    {
        DateOnly Today() => DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);

        RuleFor(x => x.LicenceNumber)
            .Must(ValidationRules.LicenceNumber.Allows).WithMessage(ValidationMessages.LicenceNumber);

        RuleFor(x => x.LegalType)
            .MustAsync((code, ct) => referenceData.ExistsAsync(LookupType.LegalType, code, ct))
            .WithMessage(ValidationMessages.LegalType);

        RuleFor(x => x.IssueDate)
            .NotNull().WithMessage(ValidationMessages.IssueDate)
            .Must(date => date >= Earliest && date <= Today()).WithMessage(ValidationMessages.IssueDate);

        RuleFor(x => x.ExpiryDate)
            .NotNull().WithMessage(ValidationMessages.ExpiryDate)
            .Must((request, expiry) => request.IssueDate is null || expiry > request.IssueDate).WithMessage(ValidationMessages.ExpiryDate)
            .Must(expiry => expiry >= Today()).WithMessage(ValidationMessages.LicenceExpired);
    }
}
