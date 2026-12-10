namespace CorporateOnboarding.Api.Entities;

public class AuditEntry
{
    public long Id { get; set; }
    public DateTime OccurredAt { get; set; }
    public string Action { get; set; } = string.Empty;
    public Guid? ApplicationId { get; set; }

    public string? Details { get; set; }

    public string? CorrelationId { get; set; }
}
