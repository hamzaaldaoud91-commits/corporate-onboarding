using System.Text.Json;

namespace CorporateOnboarding.Api.Contracts.Audit;

public sealed record AuditEventRequest(
    string Action,
    Guid? ApplicationId,
    Dictionary<string, JsonElement>? Details);

public sealed class AuditEventRequestValidator : ValidatorBase<AuditEventRequest>
{
    public AuditEventRequestValidator()
    {
        RuleFor(x => x.Action)
            .NotEmpty()
            .MaximumLength(100)
            .Matches(@"^[a-z][a-z0-9.\-]*$");

        RuleFor(x => x.Details)
            .Must(details => details is null || details.Count <= 20)
            .WithMessage("An audit entry can carry at most 20 details.");
    }
}

public sealed record AuditEntryResponse(
    long Id,
    DateTime OccurredAt,
    string Action,
    Guid? ApplicationId,
    string? Details);
