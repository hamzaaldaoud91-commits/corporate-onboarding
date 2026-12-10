using System.Text.RegularExpressions;

namespace CorporateOnboarding.Api.Abstractions.Consts;

public static class ValidationRules
{
    public const int StakeholdersMaximum = 10;
    public const int MinimumStakeholderAge = 18;

    private const RegexOptions Options = RegexOptions.CultureInvariant | RegexOptions.Compiled;

    public static readonly Regex CompanyName = new(@"^(?=.*\p{L})[\p{L}\p{N} &.,'()\-/]{2,100}$", Options);
    public static readonly Regex PersonName = new(@"^(?=.{3,100}$)\p{L}+(?: \p{L}+)+$", Options);
    public static readonly Regex Email = new(@"^(?=.{6,254}$)[A-Za-z0-9._%+\-]+@[A-Za-z0-9](?:[A-Za-z0-9\-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9\-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$", Options);
    public static readonly Regex UaeMobile = new(@"^5\d{8}$", Options);
    public static readonly Regex OtpCode = new(@"^\d{6}$", Options);
    public static readonly Regex LicenceNumber = new(@"^(?=.*\d)[A-Za-z0-9][A-Za-z0-9\-/]{3,19}$", Options);
    public static readonly Regex EntityName = new(@"^(?=.*\p{L})[\p{L}\p{N} &.,'()\-/]{2,150}$", Options);
    public static readonly Regex PassportNumber = new(@"^[A-Za-z0-9]{6,12}$", Options);
    public static readonly Regex RegistrationNumber = new(@"^[A-Za-z0-9][A-Za-z0-9\-/]{2,29}$", Options);
    public static readonly Regex UsTaxId = new(@"^\d{9}$", Options);
    public static readonly Regex AddressLine = new(@"^(?=.*\p{L})[\p{L}\p{N} #.,'\-/]{5,100}$", Options);
    public static readonly Regex City = new(@"^(?=.{2,50}$)\p{L}+(?:[ '\-]\p{L}+)*$", Options);
    public static readonly Regex ZipCode = new(@"^\d{5}(?:-\d{4})?$", Options);

    public static readonly HashSet<string> PersonalEmailDomains = new(StringComparer.OrdinalIgnoreCase)
    {
        "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.uk", "ymail.com", "rocketmail.com",
        "hotmail.com", "hotmail.co.uk", "outlook.com", "live.com", "msn.com", "icloud.com", "me.com",
        "mac.com", "aol.com", "proton.me", "protonmail.com", "gmx.com", "gmx.net", "mail.com",
        "yandex.com", "yandex.ru", "zoho.com", "inbox.com"
    };

    public static bool Allows(this Regex rule, string? value) =>
        !string.IsNullOrWhiteSpace(value) && rule.IsMatch(value.Trim());

    public static bool IsBusinessEmail(string? email)
    {
        if (!Email.Allows(email)) return true;
        var domain = email!.Trim()[(email.Trim().LastIndexOf('@') + 1)..];
        return !PersonalEmailDomains.Contains(domain);
    }

    public static bool HasAtMostTwoDecimals(decimal value) => decimal.Round(value, 2) == value;
}
