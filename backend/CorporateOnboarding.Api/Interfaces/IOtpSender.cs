namespace CorporateOnboarding.Api.Interfaces;

public interface IOtpSender
{
    Task SendAsync(OtpChannel channel, string target, string code, CancellationToken cancellationToken = default);
}
