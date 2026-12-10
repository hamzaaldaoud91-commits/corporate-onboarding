namespace CorporateOnboarding.Api.Contracts.Stakeholders;

public sealed class StakeholderRequestValidator : ValidatorBase<StakeholderRequest>
{
    public StakeholderRequestValidator(TimeProvider clock, IReferenceDataService referenceData)
    {
        DateOnly Today() => DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);

        RuleFor(x => x.Type)
            .NotNull().WithMessage(ValidationMessages.StakeholderType)
            .IsInEnum().WithMessage(ValidationMessages.StakeholderType);

        RuleFor(x => x.Role)
            .MustAsync((code, ct) => referenceData.ExistsAsync(LookupType.StakeholderRole, code, ct))
            .WithMessage(ValidationMessages.StakeholderRole);

        RuleFor(x => x.OwnershipPercentage)
            .NotNull().WithMessage(ValidationMessages.Ownership)
            .InclusiveBetween(0m, 100m).WithMessage(ValidationMessages.Ownership)
            .Must(value => ValidationRules.HasAtMostTwoDecimals(value!.Value)).WithMessage(ValidationMessages.Ownership);

        When(x => x.Type == StakeholderType.Individual, () =>
        {
            RuleFor(x => x.FullName)
                .Must(ValidationRules.PersonName.Allows).WithMessage(ValidationMessages.StakeholderFullName);

            RuleFor(x => x.Nationality)
                .MustAsync((code, ct) => referenceData.ExistsAsync(LookupType.Country, code, ct))
                .WithMessage(ValidationMessages.Nationality);

            RuleFor(x => x.DateOfBirth)
                .NotNull().WithMessage(ValidationMessages.DateOfBirth)
                .Must(date => date <= Today() && date > Today().AddYears(-120)).WithMessage(ValidationMessages.DateOfBirth)
                .Must(date => date <= Today().AddYears(-ValidationRules.MinimumStakeholderAge)).WithMessage(ValidationMessages.MinimumAge);

            RuleFor(x => x.PassportNumber)
                .Must(ValidationRules.PassportNumber.Allows).WithMessage(ValidationMessages.PassportNumber);
        });

        When(x => x.Type == StakeholderType.Entity, () =>
        {
            RuleFor(x => x.EntityName)
                .Must(ValidationRules.EntityName.Allows).WithMessage(ValidationMessages.EntityName);

            RuleFor(x => x.CountryOfIncorporation)
                .MustAsync((code, ct) => referenceData.ExistsAsync(LookupType.Country, code, ct))
                .WithMessage(ValidationMessages.CountryOfIncorporation);

            RuleFor(x => x.RegistrationNumber)
                .Must(ValidationRules.RegistrationNumber.Allows).WithMessage(ValidationMessages.RegistrationNumber);
        });

        When(x => x.IsUsPerson, () =>
        {
            RuleFor(x => x.UsTaxId)
                .Must(ValidationRules.UsTaxId.Allows).WithMessage(ValidationMessages.UsTaxId);

            RuleFor(x => x.UsAddress)
                .NotNull().WithMessage(ValidationMessages.UsAddressLine);

            RuleFor(x => x.UsAddress!.AddressLine)
                .Must(ValidationRules.AddressLine.Allows).WithMessage(ValidationMessages.UsAddressLine)
                .When(x => x.UsAddress is not null);

            RuleFor(x => x.UsAddress!.City)
                .Must(ValidationRules.City.Allows).WithMessage(ValidationMessages.UsCity)
                .When(x => x.UsAddress is not null);

            RuleFor(x => x.UsAddress!.State)
                .MustAsync((code, ct) => referenceData.ExistsAsync(LookupType.UsState, code, ct))
                .WithMessage(ValidationMessages.UsState)
                .When(x => x.UsAddress is not null);

            RuleFor(x => x.UsAddress!.ZipCode)
                .Must(ValidationRules.ZipCode.Allows).WithMessage(ValidationMessages.UsZipCode)
                .When(x => x.UsAddress is not null);
        });
    }
}
