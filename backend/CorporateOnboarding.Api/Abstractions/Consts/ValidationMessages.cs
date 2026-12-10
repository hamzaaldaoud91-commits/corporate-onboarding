namespace CorporateOnboarding.Api.Abstractions.Consts;

public static class ValidationMessages
{
    public const string CompanyName = "Please enter a valid Company Name";
    public const string RepresentativeName = "Please enter a valid Full Name";
    public const string BusinessEmail = "Please enter a valid Business Email";
    public const string PersonalEmail = "Please use a business email address, not a personal one";
    public const string Mobile = "Please enter a valid Mobile Number";
    public const string MobileNotVerified = "Please verify the Mobile Number";
    public const string EmailNotVerified = "Please verify the Business Email";
    public const string OtpCode = "Please enter the 6-digit code";

    public const string LicenceNumber = "Please enter a valid Trade Licence Number";
    public const string LegalType = "Please select a Legal Type";
    public const string IssueDate = "Please enter a valid Issue Date";
    public const string ExpiryDate = "Please enter a valid Expiry Date";
    public const string LicenceExpired = "This trade licence has expired. Please upload a valid licence to continue";

    public const string CompanyType = "Please select a Company Type";
    public const string Sector = "Please select a Sector";
    public const string Industry = "Please select an Industry";
    public const string StaffRange = "Please select the Number of Staff";
    public const string Emirate = "Please select an Emirate";
    public const string Branch = "Please select a Branch";
    public const string Currencies = "Please select at least one Currency";

    public const string StakeholderType = "Please select a Stakeholder Type";
    public const string StakeholderRole = "Please select a Role";
    public const string StakeholderFullName = "Please enter a valid Full Name";
    public const string Nationality = "Please select a Nationality";
    public const string DateOfBirth = "Please enter a valid Date of Birth";
    public const string MinimumAge = "Stakeholder must be at least 18 years old";
    public const string PassportNumber = "Please enter a valid Passport Number";
    public const string EntityName = "Please enter a valid Entity Name";
    public const string CountryOfIncorporation = "Please select a Country of Incorporation";
    public const string RegistrationNumber = "Please enter a valid Registration Number";
    public const string Ownership = "Please enter a valid Ownership Percentage";
    public const string UsTaxId = "Please enter a valid TIN/SSN (9 digits)";
    public const string UsAddressLine = "Please enter a valid Address";
    public const string UsCity = "Please enter a valid City";
    public const string UsState = "Please select a State";
    public const string UsZipCode = "Please enter a valid ZIP Code";
    public const string StakeholdersRequired = "Please add at least one stakeholder";
    public const string StakeholdersMaximum = "You can add up to 10 stakeholders";
    public const string OwnershipTotal = "Total ownership cannot exceed 100%";

    public const string KfsAndTerms = "Please accept the Key Facts Statement and Terms & Conditions";
    public const string Declaration = "Please accept the Declaration";
}
