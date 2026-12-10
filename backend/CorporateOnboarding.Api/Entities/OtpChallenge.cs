namespace CorporateOnboarding.Api.Entities;

public class OtpChallenge
{
    public Guid Id { get; set; }
    public OtpChannel Channel { get; set; }

    public string Target { get; set; } = string.Empty;

    public string CodeHash { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime ExpiresAt { get; set; }
    public int FailedAttempts { get; set; }
    public DateTime? VerifiedAt { get; set; }
    public string? VerificationToken { get; set; }
    public DateTime? ConsumedAt { get; set; }
}
