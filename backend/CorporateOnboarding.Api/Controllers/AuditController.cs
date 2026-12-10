namespace CorporateOnboarding.Api.Controllers;

[ApiController]
[Route("api/audit")]
public class AuditController(IAuditService audit) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Log(AuditEventRequest request, CancellationToken cancellationToken)
    {
        await audit.LogAsync(request, cancellationToken);
        return Accepted();
    }

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] Guid? applicationId, [FromQuery] int take = 100, CancellationToken cancellationToken = default) =>
        Ok(await audit.ListAsync(applicationId, take, cancellationToken));
}
