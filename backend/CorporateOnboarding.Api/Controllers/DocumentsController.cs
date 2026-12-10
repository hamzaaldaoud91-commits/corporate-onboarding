namespace CorporateOnboarding.Api.Controllers;

[ApiController]
[Route("api/applications/{applicationId:guid}")]
public class DocumentsController(IDocumentService documents) : ControllerBase
{
    private const long RequestLimit = 12 * 1024 * 1024;

    [HttpPost("trade-licence/file")]
    [RequestSizeLimit(RequestLimit)]
    [RequestFormLimits(MultipartBodyLengthLimit = RequestLimit)]
    public async Task<IActionResult> UploadTradeLicence(Guid applicationId, IFormFile? file, CancellationToken cancellationToken)
    {
        var result = await documents.UploadTradeLicenceAsync(applicationId, file, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPut("documents/{documentType}")]
    [RequestSizeLimit(RequestLimit)]
    [RequestFormLimits(MultipartBodyLengthLimit = RequestLimit)]
    public async Task<IActionResult> Upload(Guid applicationId, string documentType, IFormFile? file, CancellationToken cancellationToken)
    {
        var result = await documents.UploadAsync(applicationId, documentType, file, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpDelete("documents/{documentType}")]
    public async Task<IActionResult> Remove(Guid applicationId, string documentType, CancellationToken cancellationToken)
    {
        var result = await documents.RemoveAsync(applicationId, documentType, cancellationToken);
        return result.IsSuccess ? NoContent() : result.ToProblem();
    }
}
