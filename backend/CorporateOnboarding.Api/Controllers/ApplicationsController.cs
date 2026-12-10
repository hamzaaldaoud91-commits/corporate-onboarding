namespace CorporateOnboarding.Api.Controllers;

[ApiController]
[Route("api/applications")]
public class ApplicationsController(IApplicationService applications, ISubmissionService submissions) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] ApplicationListQuery query, CancellationToken cancellationToken) =>
        Ok(await applications.ListAsync(query, cancellationToken));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id, CancellationToken cancellationToken)
    {
        var result = await applications.GetAsync(id, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateApplicationRequest request, CancellationToken cancellationToken)
    {
        var result = await applications.CreateAsync(request, cancellationToken);
        return result.IsSuccess ? CreatedAtAction(nameof(Get), new { id = result.Value.Id }, result.Value) : result.ToProblem();
    }

    [HttpPut("{id:guid}/lead")]
    public async Task<IActionResult> UpdateLead(Guid id, UpdateLeadRequest request, CancellationToken cancellationToken)
    {
        var result = await applications.UpdateLeadAsync(id, request, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPut("{id:guid}/trade-licence")]
    public async Task<IActionResult> SaveTradeLicence(Guid id, SaveTradeLicenceRequest request, CancellationToken cancellationToken)
    {
        var result = await applications.SaveTradeLicenceAsync(id, request, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPut("{id:guid}/company")]
    public async Task<IActionResult> SaveCompanyDetails(Guid id, SaveCompanyDetailsRequest request, CancellationToken cancellationToken)
    {
        var result = await applications.SaveCompanyDetailsAsync(id, request, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPut("{id:guid}/stakeholders")]
    public async Task<IActionResult> SaveStakeholders(Guid id, SaveStakeholdersRequest request, CancellationToken cancellationToken)
    {
        var result = await applications.SaveStakeholdersAsync(id, request, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPost("{id:guid}/documents/complete")]
    public async Task<IActionResult> CompleteDocuments(Guid id, CancellationToken cancellationToken)
    {
        var result = await applications.CompleteDocumentsAsync(id, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPost("{id:guid}/submit")]
    public async Task<IActionResult> Submit(
        Guid id,
        SubmitApplicationRequest request,
        [FromHeader(Name = "Idempotency-Key")] string? idempotencyKey,
        CancellationToken cancellationToken)
    {
        var result = await submissions.SubmitAsync(id, request, idempotencyKey, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }
}
