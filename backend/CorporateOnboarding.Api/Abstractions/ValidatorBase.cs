namespace CorporateOnboarding.Api.Abstractions;

public abstract class ValidatorBase<T> : AbstractValidator<T>
{
    protected ValidatorBase()
    {
        RuleLevelCascadeMode = CascadeMode.Stop;
    }
}
