using System.Security.Cryptography;
using CorporateOnboarding.Api.Persistence.Seed;

namespace CorporateOnboarding.Api.Services;

public class MockTradeLicenceOcrService(TimeProvider clock) : ITradeLicenceOcrService
{
    private static readonly string[] LegalTypes = ["llc", "sole-establishment", "fzco", "fze", "civil-company"];

    public Task<TradeLicenceOcrResponse> ReadAsync(string fileName, byte[] content, CancellationToken cancellationToken = default)
    {
        var name = fileName.ToLowerInvariant();
        if (name.Contains("unreadable"))
            return Task.FromResult(new TradeLicenceOcrResponse(false, null, null, null, null));

        var hash = SHA256.HashData(content);
        var today = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);

        var number = $"CN-{BitConverter.ToUInt32(hash, 0) % 9_000_000 + 1_000_000:D7}";
        if (name.Contains("duplicate-submitted"))
            number = DemoData.SubmittedLicenceNumber;
        else if (name.Contains("duplicate-draft"))
            number = DemoData.DraftLicenceNumber;

        var expiry = name.Contains("expired")
            ? today.AddDays(-15 - hash[4] % 60)
            : today.AddMonths(6 + hash[4] % 18);
        var issue = expiry.AddYears(-2);

        return Task.FromResult(new TradeLicenceOcrResponse(true, number, LegalTypes[hash[5] % LegalTypes.Length], issue, expiry));
    }
}
