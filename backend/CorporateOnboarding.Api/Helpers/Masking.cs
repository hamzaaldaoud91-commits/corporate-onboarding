namespace CorporateOnboarding.Api.Helpers;

public static class Masking
{
    public static string Mobile(string mobile) =>
        mobile.Length < 9 ? "+971 •••" : $"+971 {mobile[..2]} ••• {mobile[^4..]}";

    public static string Email(string email)
    {
        var at = email.IndexOf('@');
        return at <= 0 ? "•••" : $"{email[0]}•••{email[at..]}";
    }

    public static string Target(OtpChannel channel, string target) =>
        channel == OtpChannel.Mobile ? Mobile(target) : Email(target);
}
