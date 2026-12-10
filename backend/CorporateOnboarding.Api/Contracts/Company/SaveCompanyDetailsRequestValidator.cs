namespace CorporateOnboarding.Api.Contracts.Company;

public sealed class SaveCompanyDetailsRequestValidator : ValidatorBase<SaveCompanyDetailsRequest>
{
    public SaveCompanyDetailsRequestValidator(IReferenceDataService referenceData)
    {
        RuleFor(x => x.CompanyType)
            .NotNull().WithMessage(ValidationMessages.CompanyType)
            .IsInEnum().WithMessage(ValidationMessages.CompanyType);

        RuleFor(x => x.Sector)
            .MustAsync((code, ct) => referenceData.ExistsAsync(LookupType.Sector, code, ct))
            .WithMessage(ValidationMessages.Sector);

        RuleFor(x => x.Industry)
            .MustAsync((request, code, ct) => referenceData.BelongsToAsync(LookupType.Industry, code, request.Sector, ct))
            .WithMessage(ValidationMessages.Industry);

        RuleFor(x => x.StaffRange)
            .MustAsync((code, ct) => referenceData.ExistsAsync(LookupType.StaffRange, code, ct))
            .WithMessage(ValidationMessages.StaffRange);

        RuleFor(x => x.Emirate)
            .MustAsync((code, ct) => referenceData.ExistsAsync(LookupType.Emirate, code, ct))
            .WithMessage(ValidationMessages.Emirate);

        RuleFor(x => x.Branch)
            .MustAsync((request, code, ct) => referenceData.BelongsToAsync(LookupType.Branch, code, request.Emirate, ct))
            .WithMessage(ValidationMessages.Branch);

        RuleFor(x => x.Currencies)
            .NotEmpty().WithMessage(ValidationMessages.Currencies)
            .Must(codes => codes.Distinct().Count() == codes.Count).WithMessage(ValidationMessages.Currencies)
            .MustAsync(async (codes, ct) =>
            {
                foreach (var code in codes)
                    if (!await referenceData.ExistsAsync(LookupType.Currency, code, ct))
                        return false;
                return true;
            })
            .WithMessage(ValidationMessages.Currencies);
    }
}
