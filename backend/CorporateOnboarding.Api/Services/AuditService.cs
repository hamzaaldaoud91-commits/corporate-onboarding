using System.Text.Json;

namespace CorporateOnboarding.Api.Services;

public class AuditService(
    ApplicationDbContext db,
    TimeProvider clock,
    IHttpContextAccessor httpContext,
    ILogger<AuditService> logger) : IAuditService
{
    private static readonly string[] SecretWords = ["code", "otp", "token", "password", "pin", "secret"];

    public async Task LogAsync(AuditEventRequest request, CancellationToken cancellationToken = default)
    {
        var details = Clean(request.Details);
        var json = details.Count == 0 ? null : JsonSerializer.Serialize(details);

        db.AuditEntries.Add(new AuditEntry
        {
            OccurredAt = clock.GetUtcNow().UtcDateTime,
            Action = request.Action,
            ApplicationId = request.ApplicationId,
            Details = json,
            CorrelationId = httpContext.HttpContext?.TraceIdentifier
        });
        await db.SaveChangesAsync(cancellationToken);

        logger.LogInformation("Audit {Action} for application {ApplicationId}: {Details}", request.Action, request.ApplicationId, json);
    }

    public async Task<IReadOnlyList<AuditEntryResponse>> ListAsync(Guid? applicationId, int take, CancellationToken cancellationToken = default)
    {
        var entries = db.AuditEntries.AsNoTracking();
        if (applicationId is { } id)
            entries = entries.Where(e => e.ApplicationId == id);

        return await entries
            .OrderByDescending(e => e.Id)
            .Take(Math.Clamp(take, 1, 500))
            .Select(e => new AuditEntryResponse(e.Id, e.OccurredAt, e.Action, e.ApplicationId, e.Details))
            .ToListAsync(cancellationToken);
    }

    private static Dictionary<string, object?> Clean(Dictionary<string, JsonElement>? details)
    {
        var clean = new Dictionary<string, object?>();
        if (details is null)
            return clean;

        foreach (var (key, value) in details.Take(20))
        {
            if (SecretWords.Any(word => key.Contains(word, StringComparison.OrdinalIgnoreCase)))
                continue;

            clean[key] = value.ValueKind switch
            {
                JsonValueKind.String => Truncate(value.GetString()),
                JsonValueKind.Number => value.TryGetInt64(out var whole) ? whole : value.GetDouble(),
                JsonValueKind.True => true,
                JsonValueKind.False => false,
                JsonValueKind.Null => null,
                _ => Truncate(value.GetRawText())
            };
        }

        return clean;
    }

    private static string? Truncate(string? value) => value is { Length: > 200 } ? value[..200] : value;
}
