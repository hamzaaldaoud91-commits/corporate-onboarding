namespace CorporateOnboarding.Api.Mapping;

public static class ApplicationMappings
{
    public static ApplicationResponse ToResponse(this OnboardingApplication application)
    {
        var licenceFile = application.Documents.FirstOrDefault(d => d.DocumentType == DocumentTypes.TradeLicence);

        return new ApplicationResponse(
            application.Id,
            application.Reference,
            application.Status,
            application.LastCompletedStep,
            application.CreatedAt,
            application.UpdatedAt,
            application.SubmittedAt,
            new LeadResponse(application.CompanyName, application.RepresentativeName, application.Email, application.Mobile),
            new TradeLicenceResponse(
                application.TradeLicenceNumber,
                application.LegalType,
                application.LicenceIssueDate,
                application.LicenceExpiryDate,
                IsLocked: application.TradeLicenceNumber is not null,
                licenceFile?.ToResponse()),
            new CompanyDetailsResponse(
                application.CompanyCategory,
                application.Sector,
                application.Industry,
                application.StaffRange,
                application.Emirate,
                application.Branch,
                application.Currencies),
            application.Stakeholders.OrderBy(s => s.SortOrder).Select(s => s.ToResponse()).ToList(),
            application.Documents
                .Where(d => d.DocumentType != DocumentTypes.TradeLicence)
                .OrderBy(d => d.UploadedAt)
                .Select(d => d.ToResponse())
                .ToList(),
            new ConsentsResponse(application.KfsAndTermsAccepted, application.DeclarationAccepted, application.PromotionalConsent));
    }

    public static StakeholderResponse ToResponse(this Stakeholder stakeholder) => new(
        stakeholder.Id,
        stakeholder.Type,
        stakeholder.Role,
        stakeholder.OwnershipPercentage,
        stakeholder.FullName,
        stakeholder.Nationality,
        stakeholder.DateOfBirth,
        stakeholder.PassportNumber,
        stakeholder.EntityName,
        stakeholder.CountryOfIncorporation,
        stakeholder.RegistrationNumber,
        stakeholder.UsTaxId,
        stakeholder.UsAddressLine is null
            ? null
            : new UsAddressDto(stakeholder.UsAddressLine, stakeholder.UsCity ?? string.Empty, stakeholder.UsState ?? string.Empty, stakeholder.UsZipCode ?? string.Empty));

    public static DocumentResponse ToResponse(this ApplicationDocument document) => new(
        document.Id,
        document.DocumentType,
        document.FileName,
        document.ContentType,
        document.SizeBytes,
        document.UploadedAt);

    public static void ApplyTo(this StakeholderRequest request, Stakeholder stakeholder, int sortOrder)
    {
        var individual = request.Type == StakeholderType.Individual;
        var usPerson = request.IsUsPerson;

        stakeholder.SortOrder = sortOrder;
        stakeholder.Type = request.Type!.Value;
        stakeholder.Role = request.Role.Trim();
        stakeholder.OwnershipPercentage = request.OwnershipPercentage!.Value;

        stakeholder.FullName = individual ? request.FullName?.Trim() : null;
        stakeholder.Nationality = individual ? request.Nationality?.Trim().ToUpperInvariant() : null;
        stakeholder.DateOfBirth = individual ? request.DateOfBirth : null;
        stakeholder.PassportNumber = individual ? request.PassportNumber?.Trim().ToUpperInvariant() : null;

        stakeholder.EntityName = individual ? null : request.EntityName?.Trim();
        stakeholder.CountryOfIncorporation = individual ? null : request.CountryOfIncorporation?.Trim().ToUpperInvariant();
        stakeholder.RegistrationNumber = individual ? null : request.RegistrationNumber?.Trim().ToUpperInvariant();

        stakeholder.UsTaxId = usPerson ? request.UsTaxId?.Trim() : null;
        stakeholder.UsAddressLine = usPerson ? request.UsAddress?.AddressLine.Trim() : null;
        stakeholder.UsCity = usPerson ? request.UsAddress?.City.Trim() : null;
        stakeholder.UsState = usPerson ? request.UsAddress?.State.Trim().ToUpperInvariant() : null;
        stakeholder.UsZipCode = usPerson ? request.UsAddress?.ZipCode.Trim() : null;
    }
}
