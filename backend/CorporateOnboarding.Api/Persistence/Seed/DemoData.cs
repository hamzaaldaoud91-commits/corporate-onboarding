namespace CorporateOnboarding.Api.Persistence.Seed;

public static class DemoData
{
    public const string SubmittedLicenceNumber = "CN-1000001";

    public const string DraftLicenceNumber = "CN-1000002";

    public static async Task SeedIfEmptyAsync(ApplicationDbContext db, TimeProvider clock, CancellationToken cancellationToken = default)
    {
        if (await db.Applications.AnyAsync(cancellationToken))
            return;

        db.Applications.AddRange(Build(clock.GetUtcNow().UtcDateTime));
        await db.SaveChangesAsync(cancellationToken);
    }

    public static IEnumerable<OnboardingApplication> Build(DateTime now)
    {
        yield return Application(now, "CAO-2026-000101", 12, ApplicationStatus.Submitted, WizardSteps.Review,
            "Al Noor Trading LLC", "Omar Khalid Al Mansoori", "omar@alnoortrading.ae", "501234567",
            SubmittedLicenceNumber, "llc", CompanyCategory.Mainland, "trade", "general-trading", "11-50", "DXB", "dxb-deira", ["AED", "USD"],
            Person("Omar Khalid Al Mansoori", "AE", "shareholder", 60m, new DateOnly(1984, 3, 12), "P1234567"),
            Person("Fatima Hassan Al Zaabi", "AE", "shareholder", 40m, new DateOnly(1988, 7, 2), "P7654321"));

        yield return Application(now, "CAO-2026-000102", 2, ApplicationStatus.Draft, WizardSteps.Company,
            "Gulf Bridge Logistics FZE", "Priya Raman Nair", "priya.nair@gulfbridge.ae", "552345678",
            DraftLicenceNumber, "fze", CompanyCategory.FreeZone, "logistics", "freight", "51-200", "DXB", "dxb-jlt", ["AED", "USD", "EUR"]);

        yield return Application(now, "CAO-2026-000103", 30, ApplicationStatus.Approved, WizardSteps.Review,
            "Desert Rose Interiors", "Layla Ahmed Haddad", "layla@desertrose.ae", "563456789",
            "CN-1000003", "sole-establishment", CompanyCategory.Mainland, "industrial", "construction", "1-10", "SHJ", "shj-main", ["AED"],
            Person("Layla Ahmed Haddad", "JO", "shareholder", 100m, new DateOnly(1990, 11, 23), "N4455667"));

        yield return Application(now, "CAO-2026-000104", 21, ApplicationStatus.Rejected, WizardSteps.Review,
            "Blue Wave Marine Services LLC", "Ahmed Saeed Al Kaabi", "ahmed@bluewavemarine.ae", "504567891",
            "CN-1000004", "llc", CompanyCategory.Mainland, "logistics", "marine", "11-50", "FUJ", "fuj-main", ["AED", "USD"],
            Person("Ahmed Saeed Al Kaabi", "AE", "shareholder", 51m, new DateOnly(1979, 1, 30), "P2233445"),
            Entity("Northsea Holdings Ltd", "GB", "shareholder", 49m, "09876543"));

        yield return Application(now, "CAO-2026-000105", 5, ApplicationStatus.Draft, WizardSteps.Stakeholders,
            "Falcon Tech Solutions FZ-LLC", "Daniel Joseph Carter", "daniel@falcontech.io", "585678912",
            "CN-1000005", "fzco", CompanyCategory.FreeZone, "services", "it-services", "11-50", "DXB", "dxb-business-bay", ["AED", "USD"],
            UsPerson("Daniel Joseph Carter", "shareholder", 70m, new DateOnly(1986, 5, 17), "567812345",
                "123456789", "1200 Market Street", "San Francisco", "CA", "94103"),
            Person("Rana Youssef Khoury", "LB", "shareholder", 30m, new DateOnly(1992, 9, 8), "RL998877"));

        yield return Application(now, "CAO-2026-000106", 1, ApplicationStatus.Draft, WizardSteps.Documents,
            "Emirates Fresh Foods LLC", "Hamad Rashid Al Nuaimi", "hamad@emiratesfresh.ae", "566789123",
            "CN-1000006", "llc", CompanyCategory.Mainland, "trade", "wholesale", "201-500", "AUH", "auh-main", ["AED"],
            Person("Hamad Rashid Al Nuaimi", "AE", "shareholder", 100m, new DateOnly(1975, 12, 4), "P5566778"));

        yield return Application(now, "CAO-2026-000107", 7, ApplicationStatus.Submitted, WizardSteps.Review,
            "Oasis Health Clinics LLC", "Sara Mahmoud Fathy", "sara.fathy@oasisclinics.ae", "507891234",
            "CN-1000007", "llc", CompanyCategory.Mainland, "healthcare", "clinics", "51-200", "AUH", "al-ain", ["AED", "EUR"],
            Person("Sara Mahmoud Fathy", "EG", "shareholder", 50m, new DateOnly(1983, 6, 19), "A1239876"),
            Entity("Oasis Healthcare Holding PJSC", "AE", "shareholder", 50m, "CN-2002002"));

        yield return Application(now, "CAO-2026-000108", 45, ApplicationStatus.Approved, WizardSteps.Review,
            "Horizon Global Consulting (UAE Branch)", "James Edward Whitmore", "james.whitmore@horizonglobal.co.uk", "548912345",
            "CN-1000008", "foreign-branch", CompanyCategory.ForeignBranch, "services", "consulting", "11-50", "DXB", "dxb-difc", ["AED", "GBP", "USD"],
            Entity("Horizon Global Consulting Ltd", "GB", "shareholder", 100m, "04512378"));
    }

    private static OnboardingApplication Application(
        DateTime now, string reference, int daysAgo, ApplicationStatus status, int lastCompletedStep,
        string companyName, string representative, string email, string mobile,
        string licenceNumber, string legalType, CompanyCategory category, string sector, string industry,
        string staff, string emirate, string branch, List<string> currencies, params Stakeholder[] stakeholders)
    {
        var createdAt = now.AddDays(-daysAgo).AddHours(-3);
        var issued = DateOnly.FromDateTime(createdAt).AddYears(-1);
        var submitted = status is ApplicationStatus.Draft ? (DateTime?)null : createdAt.AddHours(2);
        var id = Guid.NewGuid();

        for (var i = 0; i < stakeholders.Length; i++)
        {
            stakeholders[i].ApplicationId = id;
            stakeholders[i].SortOrder = i + 1;
        }

        return new OnboardingApplication
        {
            Id = id,
            Reference = reference,
            Status = status,
            LastCompletedStep = lastCompletedStep,
            CreatedAt = createdAt,
            UpdatedAt = submitted ?? createdAt.AddMinutes(20),
            SubmittedAt = submitted,
            CompanyName = companyName,
            RepresentativeName = representative,
            Email = email,
            Mobile = mobile,
            MobileVerifiedAt = createdAt,
            EmailVerifiedAt = createdAt,
            TradeLicenceNumber = licenceNumber,
            LegalType = legalType,
            LicenceIssueDate = issued,
            LicenceExpiryDate = issued.AddYears(3),
            CompanyCategory = category,
            Sector = sector,
            Industry = industry,
            StaffRange = staff,
            Emirate = emirate,
            Branch = branch,
            Currencies = currencies,
            KfsAndTermsAccepted = submitted is not null,
            DeclarationAccepted = submitted is not null,
            SubmissionKey = submitted is null ? null : $"seed-{reference}",
            Stakeholders = [.. stakeholders],
            Documents =
            [
                new ApplicationDocument
                {
                    Id = Guid.NewGuid(),
                    ApplicationId = id,
                    DocumentType = DocumentTypes.TradeLicence,
                    FileName = "trade-licence.pdf",
                    ContentType = "application/pdf",
                    SizeBytes = 182_400,
                    StoragePath = "sample/trade-licence.pdf",
                    UploadedAt = createdAt.AddMinutes(5)
                }
            ]
        };
    }

    private static Stakeholder Person(string name, string nationality, string role, decimal ownership, DateOnly birth, string passport) => new()
    {
        Id = Guid.NewGuid(),
        Type = StakeholderType.Individual,
        Role = role,
        OwnershipPercentage = ownership,
        FullName = name,
        Nationality = nationality,
        DateOfBirth = birth,
        PassportNumber = passport
    };

    private static Stakeholder UsPerson(string name, string role, decimal ownership, DateOnly birth, string passport,
        string taxId, string addressLine, string city, string state, string zip)
    {
        var person = Person(name, "US", role, ownership, birth, passport);
        person.UsTaxId = taxId;
        person.UsAddressLine = addressLine;
        person.UsCity = city;
        person.UsState = state;
        person.UsZipCode = zip;
        return person;
    }

    private static Stakeholder Entity(string name, string country, string role, decimal ownership, string registration) => new()
    {
        Id = Guid.NewGuid(),
        Type = StakeholderType.Entity,
        Role = role,
        OwnershipPercentage = ownership,
        EntityName = name,
        CountryOfIncorporation = country,
        RegistrationNumber = registration
    };
}
