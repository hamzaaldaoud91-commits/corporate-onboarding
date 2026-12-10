namespace CorporateOnboarding.Api.Controllers;

[ApiController]
[Route("api/reference-data")]
public class ReferenceDataController(IReferenceDataService referenceData) : ControllerBase
{
    [HttpGet]
    [ResponseCache(Duration = 300)]
    public async Task<IActionResult> Get(CancellationToken cancellationToken) =>
        Ok(await referenceData.GetAsync(cancellationToken));
}
