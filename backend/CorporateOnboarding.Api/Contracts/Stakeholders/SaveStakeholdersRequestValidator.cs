namespace CorporateOnboarding.Api.Contracts.Stakeholders;

public sealed class SaveStakeholdersRequestValidator : ValidatorBase<SaveStakeholdersRequest>
{
    public SaveStakeholdersRequestValidator(IValidator<StakeholderRequest> stakeholderValidator)
    {
        RuleFor(x => x.Stakeholders)
            .NotEmpty().WithMessage(ValidationMessages.StakeholdersRequired)
            .Must(list => list.Count <= ValidationRules.StakeholdersMaximum).WithMessage(ValidationMessages.StakeholdersMaximum)
            .Must(list => list.Sum(s => s.OwnershipPercentage ?? 0m) <= 100m).WithMessage(ValidationMessages.OwnershipTotal);

        RuleForEach(x => x.Stakeholders).SetValidator(stakeholderValidator);
    }
}
