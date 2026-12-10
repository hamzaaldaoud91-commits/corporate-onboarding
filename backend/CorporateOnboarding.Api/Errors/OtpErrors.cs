namespace CorporateOnboarding.Api.Errors;

public static class OtpErrors
{
    public static readonly Error NotFound =
        new("Otp.NotFound", "This code is no longer valid. Please request a new code.", StatusCodes.Status404NotFound);

    public static readonly Error Expired =
        new("Otp.Expired", "This code has expired. Please request a new code.", StatusCodes.Status400BadRequest);

    public static readonly Error MaxAttempts =
        new("Otp.MaxAttempts", "Maximum attempts reached. Please request a new code.", StatusCodes.Status400BadRequest)
        {
            Data = new Dictionary<string, object?> { ["attemptsRemaining"] = 0 }
        };

    public static readonly Error MobileNotVerified =
        new("Otp.MobileNotVerified", "Please verify the mobile number first.", StatusCodes.Status400BadRequest);

    public static Error Incorrect(int attemptsRemaining) =>
        new("Otp.Incorrect",
            $"Incorrect code. You have {attemptsRemaining} {(attemptsRemaining == 1 ? "attempt" : "attempts")} left.",
            StatusCodes.Status400BadRequest)
        {
            Data = new Dictionary<string, object?> { ["attemptsRemaining"] = attemptsRemaining }
        };

    public static Error TooSoon(int retryAfterSeconds) =>
        new("Otp.TooSoon", $"Please wait {retryAfterSeconds} seconds before requesting a new code.", StatusCodes.Status429TooManyRequests)
        {
            Data = new Dictionary<string, object?> { ["retryAfterSeconds"] = retryAfterSeconds }
        };
}
