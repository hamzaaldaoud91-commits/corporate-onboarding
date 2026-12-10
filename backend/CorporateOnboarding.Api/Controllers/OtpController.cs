namespace CorporateOnboarding.Api.Controllers;

[ApiController]
[Route("api/otp")]
public class OtpController(IOtpService otp) : ControllerBase
{
    [HttpPost("send")]
    public async Task<IActionResult> Send(SendOtpRequest request, CancellationToken cancellationToken)
    {
        var result = await otp.SendAsync(request, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPost("verify")]
    public async Task<IActionResult> Verify(VerifyOtpRequest request, CancellationToken cancellationToken)
    {
        var result = await otp.VerifyAsync(request, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }
}
