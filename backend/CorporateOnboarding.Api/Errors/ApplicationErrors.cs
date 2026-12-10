namespace CorporateOnboarding.Api.Errors;

public static class ApplicationErrors
{
    public static readonly Error NotFound =
        new("Application.NotFound", "We couldn't find this application.", StatusCodes.Status404NotFound);

    public static readonly Error NotEditable =
        new("Application.NotEditable", "This application has already been submitted and can no longer be changed.", StatusCodes.Status409Conflict);

    public static readonly Error StepNotAvailable =
        new("Application.StepNotAvailable", "Please complete the previous steps first.", StatusCodes.Status409Conflict);

    public static readonly Error MobileNotVerified =
        new("Application.MobileNotVerified", ValidationMessages.MobileNotVerified, StatusCodes.Status400BadRequest);

    public static readonly Error EmailNotVerified =
        new("Application.EmailNotVerified", ValidationMessages.EmailNotVerified, StatusCodes.Status400BadRequest);

    public static readonly Error LicenceFileMissing =
        new("Application.LicenceFileMissing", "Please upload the Trade Licence", StatusCodes.Status400BadRequest);

    public static readonly Error LicenceLocked =
        new("Application.LicenceLocked", "The Trade Licence Number can't be changed once it has been saved.", StatusCodes.Status409Conflict);

    public static Error DuplicateLicence(Guid existingId, string existingReference, ApplicationStatus? existingStatus) =>
        new("Application.DuplicateLicence", "An application already exists for this trade licence.", StatusCodes.Status409Conflict)
        {
            Data = new Dictionary<string, object?>
            {
                ["existingApplicationId"] = existingId,
                ["existingReference"] = existingReference,
                ["existingStatus"] = existingStatus?.ToString(),
                ["canResume"] = existingStatus is null or ApplicationStatus.Draft
            }
        };
}
