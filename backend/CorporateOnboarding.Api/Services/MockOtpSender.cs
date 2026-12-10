using CorporateOnboarding.Api.Helpers;

namespace CorporateOnboarding.Api.Services;

public class MockOtpSender(IOptions<DemoSettings> demo, ILogger<MockOtpSender> logger) : IOtpSender
{
    public Task SendAsync(OtpChannel channel, string target, string code, CancellationToken cancellationToken = default)
    {
        if (demo.Value.Enabled)
            logger.LogInformation("[mock {Channel}] code {Code} sent to {Target}", channel, code, Masking.Target(channel, target));
        else
            logger.LogInformation("[mock {Channel}] code sent to {Target}", channel, Masking.Target(channel, target));

        return Task.CompletedTask;
    }
}
