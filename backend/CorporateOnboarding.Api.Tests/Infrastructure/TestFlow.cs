using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using CorporateOnboarding.Api.Contracts.Applications;
using CorporateOnboarding.Api.Contracts.Otp;
using CorporateOnboarding.Api.Contracts.TradeLicence;
using CorporateOnboarding.Api.Enums;

namespace CorporateOnboarding.Api.Tests.Infrastructure;

public sealed class TestFlow(HttpClient client)
{
    public const string OtpCode = "123456";

    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    public HttpClient Client => client;

    public static string NewMobile() => "5" + Random.Shared.Next(0, 100_000_000).ToString("D8");

    public static string NewEmail() => $"rm{Guid.NewGuid():N}"[..14] + "@acme-trading.ae";

    public static byte[] Pdf(string label = "test") => Encoding.ASCII.GetBytes($"%PDF-1.4\n% {label} {Guid.NewGuid()}\n%%EOF\n");

    public static byte[] Png() => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D];

    public static MultipartFormDataContent Form(byte[] content, string fileName, string contentType = "application/pdf")
    {
        var file = new ByteArrayContent(content);
        file.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        return new MultipartFormDataContent { { file, "file", fileName } };
    }

    public async Task<HttpResponseMessage> SendOtpAsync(OtpChannel channel, string target, string? mobileToken = null, Guid? applicationId = null) =>
        await client.PostAsJsonAsync("/api/otp/send", new { channel = channel.ToString(), target, mobileVerificationToken = mobileToken, applicationId }, Json);

    public async Task<HttpResponseMessage> VerifyOtpAsync(Guid challengeId, string code = OtpCode) =>
        await client.PostAsJsonAsync("/api/otp/verify", new { challengeId, code }, Json);

    public async Task<string> VerifiedTokenAsync(OtpChannel channel, string target, string? mobileToken = null)
    {
        var sent = await ReadAsync<OtpChallengeResponse>(await SendOtpAsync(channel, target, mobileToken));
        var verified = await ReadAsync<OtpVerificationResponse>(await VerifyOtpAsync(sent.ChallengeId));
        return verified.VerificationToken;
    }

    public async Task<ApplicationResponse> CreateAsync(string companyName = "Acme Trading LLC")
    {
        var mobile = NewMobile();
        var email = NewEmail();
        var mobileToken = await VerifiedTokenAsync(OtpChannel.Mobile, mobile);
        var emailToken = await VerifiedTokenAsync(OtpChannel.Email, email, mobileToken);

        var response = await client.PostAsJsonAsync("/api/applications",
            new CreateApplicationRequest(companyName, "Sara Ahmed Khan", email, mobile, mobileToken, emailToken), Json);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await ReadAsync<ApplicationResponse>(response);
    }

    public async Task<TradeLicenceUploadResponse> UploadLicenceAsync(Guid id, string fileName = "trade-licence.pdf") =>
        await ReadAsync<TradeLicenceUploadResponse>(
            await client.PostAsync($"/api/applications/{id}/trade-licence/file", Form(Pdf(fileName), fileName)));

    public async Task<HttpResponseMessage> PutLicenceAsync(Guid id, string number, string legalType, DateOnly? issued, DateOnly? expires) =>
        await client.PutAsJsonAsync($"/api/applications/{id}/trade-licence",
            new { licenceNumber = number, legalType, issueDate = issued, expiryDate = expires }, Json);

    public async Task<ApplicationResponse> SaveLicenceAsync(Guid id)
    {
        var ocr = (await UploadLicenceAsync(id)).Ocr;
        return await ReadAsync<ApplicationResponse>(await PutLicenceAsync(id, ocr.LicenceNumber!, ocr.LegalType!, ocr.IssueDate, ocr.ExpiryDate));
    }

    public async Task<HttpResponseMessage> PutCompanyAsync(Guid id, string companyType = "Mainland", string sector = "trade", string industry = "general-trading",
        string emirate = "DXB", string branch = "dxb-deira") =>
        await client.PutAsJsonAsync($"/api/applications/{id}/company",
            new { companyType, sector, industry, staffRange = "11-50", emirate, branch, currencies = new[] { "AED", "USD" } }, Json);

    public static object Individual(decimal ownership = 60m, string nationality = "AE") => new
    {
        type = "Individual", role = "shareholder", ownershipPercentage = ownership,
        fullName = "Sara Ahmed Khan", nationality, dateOfBirth = "1985-04-10", passportNumber = "P1234567"
    };

    public static object Entity(decimal ownership = 40m, string country = "GB") => new
    {
        type = "Entity", role = "shareholder", ownershipPercentage = ownership,
        entityName = "Acme Holdings Ltd", countryOfIncorporation = country, registrationNumber = "01234567"
    };

    public async Task<HttpResponseMessage> PutStakeholdersAsync(Guid id, params object[] stakeholders) =>
        await client.PutAsJsonAsync($"/api/applications/{id}/stakeholders", new { stakeholders }, Json);

    public async Task<HttpResponseMessage> SubmitAsync(Guid id, string key, bool kfs = true, bool declaration = true)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, $"/api/applications/{id}/submit")
        {
            Content = JsonContent.Create(new { kfsAndTermsAccepted = kfs, declarationAccepted = declaration, promotionalConsent = false }, options: Json)
        };
        request.Headers.Add("Idempotency-Key", key);
        return await client.SendAsync(request);
    }

    public async Task<ApplicationResponse> ReadyToSubmitAsync()
    {
        var application = await CreateAsync();
        await SaveLicenceAsync(application.Id);
        await ReadAsync<ApplicationResponse>(await PutCompanyAsync(application.Id));
        await ReadAsync<ApplicationResponse>(await PutStakeholdersAsync(application.Id, Individual(60m), Entity(40m)));
        return await ReadAsync<ApplicationResponse>(await client.PostAsync($"/api/applications/{application.Id}/documents/complete", null));
    }

    public static async Task<T> ReadAsync<T>(HttpResponseMessage response)
    {
        if (!response.IsSuccessStatusCode)
            Assert.Fail($"{(int)response.StatusCode}: {await response.Content.ReadAsStringAsync()}");
        return (await response.Content.ReadFromJsonAsync<T>(Json))!;
    }

    public static async Task<JsonElement> ProblemAsync(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;

    public static async Task<string> FieldErrorsAsync(HttpResponseMessage response) =>
        (await ProblemAsync(response)).GetProperty("errors").GetRawText();
}
