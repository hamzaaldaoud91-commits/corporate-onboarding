namespace CorporateOnboarding.Api.Entities;

public class Stakeholder
{
    public Guid Id { get; set; }
    public Guid ApplicationId { get; set; }
    public int SortOrder { get; set; }

    public StakeholderType Type { get; set; }
    public string Role { get; set; } = string.Empty;
    public decimal OwnershipPercentage { get; set; }

    public string? FullName { get; set; }
    public string? Nationality { get; set; }
    public DateOnly? DateOfBirth { get; set; }
    public string? PassportNumber { get; set; }

    public string? EntityName { get; set; }
    public string? CountryOfIncorporation { get; set; }
    public string? RegistrationNumber { get; set; }

    public string? UsTaxId { get; set; }
    public string? UsAddressLine { get; set; }
    public string? UsCity { get; set; }
    public string? UsState { get; set; }
    public string? UsZipCode { get; set; }
}
