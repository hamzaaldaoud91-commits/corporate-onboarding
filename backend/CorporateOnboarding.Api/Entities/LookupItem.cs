namespace CorporateOnboarding.Api.Entities;

public class LookupItem
{
    public int Id { get; set; }
    public LookupType Type { get; set; }
    public string Code { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string? ParentCode { get; set; }
    public int SortOrder { get; set; }
}
