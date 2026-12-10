using System.Security.Cryptography;
using System.Text;
using CorporateOnboarding.Api.Helpers;

namespace CorporateOnboarding.Api.Services;

public class OtpService(
    ApplicationDbContext db,
    IOtpSender sender,
    IOptions<OtpSettings> options,
    TimeProvider clock,
    ILogger<OtpService> logger) : IOtpService
{
    private readonly OtpSettings _settings = options.Value;
    private DateTime Now => clock.GetUtcNow().UtcDateTime;

    public async Task<Result<OtpChallengeResponse>> SendAsync(SendOtpRequest request, CancellationToken cancellationToken = default)
    {
        var channel = request.Channel!.Value;
        var target = Normalise(channel, request.Target);
        var now = Now;

        if (channel == OtpChannel.Email && !await IsMobileVerifiedAsync(request, cancellationToken))
            return Result.Failure<OtpChallengeResponse>(OtpErrors.MobileNotVerified);

        var latest = await db.OtpChallenges
            .Where(c => c.Channel == channel && c.Target == target)
            .OrderByDescending(c => c.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);

        if (latest is { VerifiedAt: null })
        {
            var wait = latest.CreatedAt.AddSeconds(_settings.ResendCooldownSeconds) - now;
            if (wait > TimeSpan.Zero)
                return Result.Failure<OtpChallengeResponse>(OtpErrors.TooSoon((int)Math.Ceiling(wait.TotalSeconds)));
        }

        var previous = await db.OtpChallenges
            .Where(c => c.Channel == channel && c.Target == target && c.VerifiedAt == null && c.ExpiresAt > now)
            .ToListAsync(cancellationToken);
        foreach (var challenge in previous)
            challenge.ExpiresAt = now;

        var code = string.IsNullOrEmpty(_settings.DemoCode)
            ? RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6")
            : _settings.DemoCode;

        var created = new OtpChallenge
        {
            Id = Guid.NewGuid(),
            Channel = channel,
            Target = target,
            CreatedAt = now,
            ExpiresAt = now.AddSeconds(_settings.LifetimeSeconds)
        };
        created.CodeHash = Hash(created.Id, code);

        db.OtpChallenges.Add(created);
        await db.SaveChangesAsync(cancellationToken);
        await sender.SendAsync(channel, target, code, cancellationToken);

        return Result.Success(new OtpChallengeResponse(
            created.Id,
            channel,
            Masking.Target(channel, target),
            created.ExpiresAt,
            _settings.LifetimeSeconds,
            _settings.ResendCooldownSeconds,
            _settings.MaxAttempts));
    }

    public async Task<Result<OtpVerificationResponse>> VerifyAsync(VerifyOtpRequest request, CancellationToken cancellationToken = default)
    {
        var challenge = await db.OtpChallenges.FirstOrDefaultAsync(c => c.Id == request.ChallengeId, cancellationToken);
        if (challenge is null)
            return Result.Failure<OtpVerificationResponse>(OtpErrors.NotFound);

        if (challenge.VerifiedAt is not null)
            return Result.Success(new OtpVerificationResponse(challenge.Id, challenge.Channel, challenge.VerificationToken!));

        if (challenge.FailedAttempts >= _settings.MaxAttempts)
            return Result.Failure<OtpVerificationResponse>(OtpErrors.MaxAttempts);

        if (Now >= challenge.ExpiresAt)
            return Result.Failure<OtpVerificationResponse>(OtpErrors.Expired);

        if (!CryptographicOperations.FixedTimeEquals(
                Encoding.ASCII.GetBytes(challenge.CodeHash),
                Encoding.ASCII.GetBytes(Hash(challenge.Id, request.Code.Trim()))))
        {
            challenge.FailedAttempts++;
            await db.SaveChangesAsync(cancellationToken);

            var remaining = _settings.MaxAttempts - challenge.FailedAttempts;
            logger.LogInformation("Wrong {Channel} code for {Target}, {Remaining} attempts left",
                challenge.Channel, Masking.Target(challenge.Channel, challenge.Target), remaining);

            return Result.Failure<OtpVerificationResponse>(remaining > 0 ? OtpErrors.Incorrect(remaining) : OtpErrors.MaxAttempts);
        }

        challenge.VerifiedAt = Now;
        challenge.VerificationToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
        await db.SaveChangesAsync(cancellationToken);

        return Result.Success(new OtpVerificationResponse(challenge.Id, challenge.Channel, challenge.VerificationToken));
    }

    public async Task<OtpChallenge?> FindVerifiedAsync(OtpChannel channel, string target, string? token, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(token))
            return null;

        var normalised = Normalise(channel, target);
        var challenge = await db.OtpChallenges.FirstOrDefaultAsync(c =>
            c.VerificationToken == token && c.Channel == channel && c.Target == normalised && c.ConsumedAt == null,
            cancellationToken);

        return challenge?.VerifiedAt is { } verifiedAt && verifiedAt.AddMinutes(_settings.VerificationTokenMinutes) >= Now
            ? challenge
            : null;
    }

    private async Task<bool> IsMobileVerifiedAsync(SendOtpRequest request, CancellationToken cancellationToken)
    {
        if (!string.IsNullOrWhiteSpace(request.MobileVerificationToken))
            return await db.OtpChallenges.AnyAsync(c =>
                c.Channel == OtpChannel.Mobile && c.VerificationToken == request.MobileVerificationToken && c.VerifiedAt != null,
                cancellationToken);

        return request.ApplicationId is { } applicationId
               && await db.Applications.AnyAsync(a => a.Id == applicationId, cancellationToken);
    }

    public static string Normalise(OtpChannel channel, string target) =>
        channel == OtpChannel.Email ? target.Trim().ToLowerInvariant() : target.Trim();

    private static string Hash(Guid challengeId, string code) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{challengeId:N}:{code}")));
}
