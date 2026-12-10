using System.ComponentModel.DataAnnotations;

namespace CorporateOnboarding.Api.Settings;

public sealed class OtpSettings
{
    public const string SectionName = "Otp";

    [Range(10, 3600)]
    public int LifetimeSeconds { get; init; } = 60;

    [Range(0, 600)]
    public int ResendCooldownSeconds { get; init; } = 30;

    [Range(1, 10)]
    public int MaxAttempts { get; init; } = 3;

    [Range(1, 240)]
    public int VerificationTokenMinutes { get; init; } = 30;

    [RegularExpression(@"^\d{6}$")]
    public string? DemoCode { get; init; }
}
