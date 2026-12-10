using CorporateOnboarding.Api.Helpers;

namespace CorporateOnboarding.Api.Controllers;

[ApiController]
[Route("api/demo")]
[DemoOnly]
public class DemoController(IDemoService demo) : ControllerBase
{
    [HttpGet]
    public IActionResult Get() => Ok(demo.GetState());

    [HttpPut("submission-failure")]
    public IActionResult SetSubmissionFailure(SetSubmissionFailureRequest request) =>
        Ok(demo.SetSubmissionFailure(request.Enabled));

    [HttpPost("reset")]
    public async Task<IActionResult> Reset(CancellationToken cancellationToken)
    {
        await demo.ResetAsync(cancellationToken);
        return NoContent();
    }
}
