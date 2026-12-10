namespace CorporateOnboarding.Api.Entities;

public class DocumentRequirement
{
    public int Id { get; set; }
    public CompanyCategory Category { get; set; }
    public string Code { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;

    public string AcceptedExtensions { get; set; } = ".pdf";

    public int MaxSizeMb { get; set; }
    public int SortOrder { get; set; }

    public IReadOnlyList<string> AcceptedExtensionList =>
        AcceptedExtensions.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
}
