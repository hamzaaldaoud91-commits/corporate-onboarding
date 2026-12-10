namespace CorporateOnboarding.Api.Contracts.Stakeholders;

public sealed record SaveStakeholdersRequest(IReadOnlyList<StakeholderRequest> Stakeholders);

public sealed record StakeholderRequest(
    Guid? Id,
    StakeholderType? Type,
    string Role,
    decimal? OwnershipPercentage,
    string? FullName,
    string? Nationality,
    DateOnly? DateOfBirth,
    string? PassportNumber,
    string? EntityName,
    string? CountryOfIncorporation,
    string? RegistrationNumber,
    string? UsTaxId,
    UsAddressDto? UsAddress)
{
    public bool IsUsPerson => StakeholderRules.IsUsPerson(Type, Nationality, CountryOfIncorporation);
}

public sealed record UsAddressDto(string AddressLine, string City, string State, string ZipCode);

public sealed record StakeholderResponse(
    Guid Id,
    StakeholderType Type,
    string Role,
    decimal OwnershipPercentage,
    string? FullName,
    string? Nationality,
    DateOnly? DateOfBirth,
    string? PassportNumber,
    string? EntityName,
    string? CountryOfIncorporation,
    string? RegistrationNumber,
    string? UsTaxId,
    UsAddressDto? UsAddress);

public static class StakeholderRules
{
    public const string UnitedStates = "US";

    public static bool IsUsPerson(StakeholderType? type, string? nationality, string? countryOfIncorporation) => type switch
    {
        StakeholderType.Individual => string.Equals(nationality, UnitedStates, StringComparison.OrdinalIgnoreCase),
        StakeholderType.Entity => string.Equals(countryOfIncorporation, UnitedStates, StringComparison.OrdinalIgnoreCase),
        _ => false
    };
}
