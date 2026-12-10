using System.Net;
using System.Net.Http.Json;
using CorporateOnboarding.Api.Contracts.Applications;
using CorporateOnboarding.Api.Contracts.Documents;
using CorporateOnboarding.Api.Contracts.Submission;
using CorporateOnboarding.Api.Enums;
using CorporateOnboarding.Api.Persistence.Seed;
using CorporateOnboarding.Api.Tests.Infrastructure;

namespace CorporateOnboarding.Api.Tests;

public class ApplicationFlowTests(TestApiFactory factory) : IClassFixture<TestApiFactory>
{
    private readonly TestFlow _flow = new(factory.CreateClient());
    private HttpClient Client => _flow.Client;

    [Fact]
    public async Task Happy_path_submits_once_even_after_a_forced_failure_and_retries()
    {
        var application = await _flow.ReadyToSubmitAsync();
        Assert.Equal(5, application.LastCompletedStep);

        await Client.PutAsJsonAsync("/api/demo/submission-failure", new { enabled = true });
        var failed = await _flow.SubmitAsync(application.Id, "key-1");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, failed.StatusCode);
        Assert.Equal("Submission.ServiceUnavailable", (await TestFlow.ProblemAsync(failed)).GetProperty("code").GetString());

        var submitted = await TestFlow.ReadAsync<SubmissionResponse>(await _flow.SubmitAsync(application.Id, "key-1"));
        Assert.Equal(ApplicationStatus.Submitted, submitted.Status);
        Assert.Equal(application.Reference, submitted.Reference);

        var replay = await TestFlow.ReadAsync<SubmissionResponse>(await _flow.SubmitAsync(application.Id, "key-1"));
        Assert.Equal(submitted.SubmittedAt, replay.SubmittedAt);

        Assert.Equal(HttpStatusCode.Conflict, (await _flow.SubmitAsync(application.Id, "key-2")).StatusCode);

        var dashboard = await TestFlow.ReadAsync<List<ApplicationSummaryResponse>>(await Client.GetAsync("/api/applications"));
        Assert.Contains(dashboard, row => row.Id == application.Id && row.Status == ApplicationStatus.Submitted);

        var edit = await _flow.PutCompanyAsync(application.Id);
        Assert.Equal("Application.NotEditable", (await TestFlow.ProblemAsync(edit)).GetProperty("code").GetString());
    }

    [Fact]
    public async Task Required_consents_must_be_ticked()
    {
        var application = await _flow.ReadyToSubmitAsync();

        var response = await _flow.SubmitAsync(application.Id, "consents", kfs: false, declaration: false);

        var errors = await TestFlow.FieldErrorsAsync(response);
        Assert.Contains("Please accept the Key Facts Statement and Terms & Conditions", errors);
        Assert.Contains("Please accept the Declaration", errors);
    }

    [Fact]
    public async Task Application_appears_on_the_dashboard_as_a_draft_once_step_3_is_saved()
    {
        var application = await _flow.CreateAsync("Hidden Until Step Three LLC");
        Assert.Null(application.Status);

        var before = await TestFlow.ReadAsync<List<ApplicationSummaryResponse>>(await Client.GetAsync("/api/applications"));
        Assert.DoesNotContain(before, row => row.Id == application.Id);

        await _flow.SaveLicenceAsync(application.Id);
        var saved = await TestFlow.ReadAsync<ApplicationResponse>(await _flow.PutCompanyAsync(application.Id));
        Assert.Equal(ApplicationStatus.Draft, saved.Status);

        var drafts = await TestFlow.ReadAsync<List<ApplicationSummaryResponse>>(await Client.GetAsync("/api/applications?status=Draft"));
        Assert.Contains(drafts, row => row.Id == application.Id && row.LastCompletedStep == 3);
    }

    [Theory]
    [InlineData(DemoData.SubmittedLicenceNumber, "Submitted", false)]
    [InlineData(DemoData.DraftLicenceNumber, "Draft", true)]
    public async Task A_licence_already_used_is_reported_with_the_existing_application(string licenceNumber, string existingStatus, bool canResume)
    {
        var application = await _flow.CreateAsync();
        var ocr = (await _flow.UploadLicenceAsync(application.Id)).Ocr;

        var response = await _flow.PutLicenceAsync(application.Id, licenceNumber.ToLowerInvariant(), "llc", ocr.IssueDate, ocr.ExpiryDate);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var problem = await TestFlow.ProblemAsync(response);
        Assert.Equal("Application.DuplicateLicence", problem.GetProperty("code").GetString());
        Assert.Equal(existingStatus, problem.GetProperty("existingStatus").GetString());
        Assert.Equal(canResume, problem.GetProperty("canResume").GetBoolean());
    }

    [Fact]
    public async Task The_mock_ocr_reads_named_scenarios()
    {
        var application = await _flow.CreateAsync();

        var duplicate = (await _flow.UploadLicenceAsync(application.Id, "licence-duplicate-draft.pdf")).Ocr;
        Assert.Equal(DemoData.DraftLicenceNumber, duplicate.LicenceNumber);

        var unreadable = (await _flow.UploadLicenceAsync(application.Id, "unreadable-scan.pdf")).Ocr;
        Assert.False(unreadable.Succeeded);
        Assert.Null(unreadable.LicenceNumber);
    }

    [Fact]
    public async Task An_expired_licence_blocks_step_2()
    {
        var application = await _flow.CreateAsync();
        var ocr = (await _flow.UploadLicenceAsync(application.Id, "trade-licence-expired.pdf")).Ocr;
        Assert.True(ocr.ExpiryDate < DateOnly.FromDateTime(factory.Clock.GetUtcNow().UtcDateTime));

        var response = await _flow.PutLicenceAsync(application.Id, ocr.LicenceNumber!, ocr.LegalType!, ocr.IssueDate, ocr.ExpiryDate);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("This trade licence has expired. Please upload a valid licence to continue", await TestFlow.FieldErrorsAsync(response));
    }

    [Fact]
    public async Task The_licence_number_is_locked_once_saved()
    {
        var application = await _flow.CreateAsync();
        var saved = await _flow.SaveLicenceAsync(application.Id);
        Assert.True(saved.TradeLicence.IsLocked);

        var response = await _flow.PutLicenceAsync(application.Id, "CN-7777777", saved.TradeLicence.LegalType!, saved.TradeLicence.IssueDate, saved.TradeLicence.ExpiryDate);

        Assert.Equal("Application.LicenceLocked", (await TestFlow.ProblemAsync(response)).GetProperty("code").GetString());
    }

    [Fact]
    public async Task Steps_cannot_be_skipped()
    {
        var application = await _flow.CreateAsync();

        var response = await _flow.PutCompanyAsync(application.Id);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("Application.StepNotAvailable", (await TestFlow.ProblemAsync(response)).GetProperty("code").GetString());
    }

    [Fact]
    public async Task Industry_and_branch_must_belong_to_the_sector_and_emirate()
    {
        var application = await _flow.CreateAsync();
        await _flow.SaveLicenceAsync(application.Id);

        var response = await _flow.PutCompanyAsync(application.Id, sector: "trade", industry: "clinics", emirate: "DXB", branch: "al-ain");

        var errors = await TestFlow.FieldErrorsAsync(response);
        Assert.Contains("Please select an Industry", errors);
        Assert.Contains("Please select a Branch", errors);
    }

    [Fact]
    public async Task Stakeholder_rules_are_enforced()
    {
        var application = await _flow.CreateAsync();
        await _flow.SaveLicenceAsync(application.Id);
        await TestFlow.ReadAsync<ApplicationResponse>(await _flow.PutCompanyAsync(application.Id));

        Assert.Contains("Please add at least one stakeholder", await TestFlow.FieldErrorsAsync(await _flow.PutStakeholdersAsync(application.Id)));
        Assert.Contains("Total ownership cannot exceed 100%",
            await TestFlow.FieldErrorsAsync(await _flow.PutStakeholdersAsync(application.Id, TestFlow.Individual(60.5m), TestFlow.Entity(39.51m))));
        Assert.Contains("You can add up to 10 stakeholders",
            await TestFlow.FieldErrorsAsync(await _flow.PutStakeholdersAsync(application.Id, Enumerable.Range(0, 11).Select(_ => TestFlow.Individual(5m)).ToArray())));

        var usEntity = await TestFlow.FieldErrorsAsync(await _flow.PutStakeholdersAsync(application.Id, TestFlow.Entity(40m, "US")));
        Assert.Contains("Please enter a valid TIN/SSN (9 digits)", usEntity);
        Assert.Contains("Please enter a valid Address", usEntity);

        var saved = await TestFlow.ReadAsync<ApplicationResponse>(await _flow.PutStakeholdersAsync(application.Id, TestFlow.Individual(60m), TestFlow.Entity(40m)));
        Assert.Equal(2, saved.Stakeholders.Count);
        Assert.Equal(4, saved.LastCompletedStep);
    }

    [Fact]
    public async Task Changing_the_company_type_drops_documents_the_new_checklist_does_not_list()
    {
        var application = await _flow.CreateAsync();
        await _flow.SaveLicenceAsync(application.Id);
        await TestFlow.ReadAsync<ApplicationResponse>(await _flow.PutCompanyAsync(application.Id, companyType: "Mainland"));
        await TestFlow.ReadAsync<ApplicationResponse>(await _flow.PutStakeholdersAsync(application.Id, TestFlow.Individual(100m)));

        await TestFlow.ReadAsync<DocumentResponse>(await Client.PutAsync($"/api/applications/{application.Id}/documents/moa", TestFlow.Form(TestFlow.Pdf(), "moa.pdf")));
        await TestFlow.ReadAsync<DocumentResponse>(await Client.PutAsync($"/api/applications/{application.Id}/documents/shareholder-passports",
            TestFlow.Form(TestFlow.Png(), "passports.png", "image/png")));

        var changed = await TestFlow.ReadAsync<ApplicationResponse>(await _flow.PutCompanyAsync(application.Id, companyType: "FreeZone"));

        Assert.Equal(["shareholder-passports"], changed.Documents.Select(d => d.DocumentType).ToArray());
        Assert.NotNull(changed.TradeLicence.File);
    }

    [Fact]
    public async Task Uploads_are_checked_for_type_size_and_real_content()
    {
        var application = await _flow.CreateAsync();
        var id = application.Id;

        var tooBig = await Client.PostAsync($"/api/applications/{id}/trade-licence/file",
            TestFlow.Form([.. TestFlow.Pdf(), .. new byte[10 * 1024 * 1024]], "big.pdf"));
        Assert.Equal("File size must not exceed 10 MB", (await TestFlow.ProblemAsync(tooBig)).GetProperty("detail").GetString());

        var wrongType = await Client.PostAsync($"/api/applications/{id}/trade-licence/file", TestFlow.Form(TestFlow.Pdf(), "licence.docx"));
        Assert.Equal("Only PDF, JPG or PNG files are allowed", (await TestFlow.ProblemAsync(wrongType)).GetProperty("detail").GetString());

        var renamed = await Client.PostAsync($"/api/applications/{id}/trade-licence/file", TestFlow.Form("hello"u8.ToArray(), "licence.pdf"));
        Assert.Equal("Document.ContentMismatch", (await TestFlow.ProblemAsync(renamed)).GetProperty("code").GetString());

        var forcedFailure = await Client.PostAsync($"/api/applications/{id}/trade-licence/file", TestFlow.Form(TestFlow.Pdf(), "licence-fail.pdf"));
        Assert.Equal(HttpStatusCode.ServiceUnavailable, forcedFailure.StatusCode);

        await _flow.SaveLicenceAsync(id);
        await TestFlow.ReadAsync<ApplicationResponse>(await _flow.PutCompanyAsync(id));
        await TestFlow.ReadAsync<ApplicationResponse>(await _flow.PutStakeholdersAsync(id, TestFlow.Individual(100m)));

        var pngForPdfOnly = await Client.PutAsync($"/api/applications/{id}/documents/moa", TestFlow.Form(TestFlow.Png(), "moa.png", "image/png"));
        Assert.Equal("Only PDF files are allowed", (await TestFlow.ProblemAsync(pngForPdfOnly)).GetProperty("detail").GetString());

        var notInChecklist = await Client.PutAsync($"/api/applications/{id}/documents/share-certificate", TestFlow.Form(TestFlow.Pdf(), "share.pdf"));
        Assert.Equal(HttpStatusCode.NotFound, notInChecklist.StatusCode);
    }

}
