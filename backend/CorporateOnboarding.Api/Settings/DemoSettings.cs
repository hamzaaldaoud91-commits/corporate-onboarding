namespace CorporateOnboarding.Api.Settings;

public sealed class DemoSettings
{
    public const string SectionName = "Demo";

    public bool Enabled { get; init; }

    public bool SeedSampleApplications { get; init; } = true;

    public string UploadFailureKeyword { get; init; } = "fail";
}
