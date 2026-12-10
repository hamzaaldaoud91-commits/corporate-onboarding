using System.ComponentModel.DataAnnotations;

namespace CorporateOnboarding.Api.Settings;

public sealed class UploadSettings
{
    public const string SectionName = "Uploads";

    [Required]
    public string StoragePath { get; init; } = "App_Data/uploads";

    [Range(1, 50)]
    public int TradeLicenceMaxSizeMb { get; init; } = 10;
}
