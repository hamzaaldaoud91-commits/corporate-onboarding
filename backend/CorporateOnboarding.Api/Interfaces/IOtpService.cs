namespace CorporateOnboarding.Api.Interfaces;

public interface IOtpService
{
    Task<Result<OtpChallengeResponse>> SendAsync(SendOtpRequest request, CancellationToken cancellationToken = default);
    Task<Result<OtpVerificationResponse>> VerifyAsync(VerifyOtpRequest request, CancellationToken cancellationToken = default);

    Task<OtpChallenge?> FindVerifiedAsync(OtpChannel channel, string target, string? token, CancellationToken cancellationToken = default);
}
