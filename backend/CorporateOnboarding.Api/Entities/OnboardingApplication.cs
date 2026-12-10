namespace CorporateOnboarding.Api.Entities;

public class OnboardingApplication
{
    public Guid Id { get; set; }
    public string Reference { get; set; } = string.Empty;

    public ApplicationStatus? Status { get; set; }

    public int LastCompletedStep { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? SubmittedAt { get; set; }

    public string CompanyName { get; set; } = string.Empty;
    public string RepresentativeName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;

    public string Mobile { get; set; } = string.Empty;

    public DateTime MobileVerifiedAt { get; set; }
    public DateTime EmailVerifiedAt { get; set; }

    public string? TradeLicenceNumber { get; set; }
    public string? LegalType { get; set; }
    public DateOnly? LicenceIssueDate { get; set; }
    public DateOnly? LicenceExpiryDate { get; set; }

    public CompanyCategory? CompanyCategory { get; set; }
    public string? Sector { get; set; }
    public string? Industry { get; set; }
    public string? StaffRange { get; set; }
    public string? Emirate { get; set; }
    public string? Branch { get; set; }
    public List<string> Currencies { get; set; } = [];

    public bool KfsAndTermsAccepted { get; set; }
    public bool DeclarationAccepted { get; set; }
    public bool PromotionalConsent { get; set; }

    public string? SubmissionKey { get; set; }

    public List<Stakeholder> Stakeholders { get; set; } = [];
    public List<ApplicationDocument> Documents { get; set; } = [];
}
