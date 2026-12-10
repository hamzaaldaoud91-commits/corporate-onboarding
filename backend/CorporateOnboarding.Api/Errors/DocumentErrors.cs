namespace CorporateOnboarding.Api.Errors;

public static class DocumentErrors
{
    public static readonly Error Empty =
        new("Document.Empty", "Please choose a file to upload.", StatusCodes.Status400BadRequest);

    public static readonly Error ContentMismatch =
        new("Document.ContentMismatch", "The file content doesn't match its type. Please upload the original file.", StatusCodes.Status400BadRequest);

    public static readonly Error NotInChecklist =
        new("Document.NotInChecklist", "This document isn't required for the selected company type.", StatusCodes.Status404NotFound);

    public static readonly Error NotFound =
        new("Document.NotFound", "This document hasn't been uploaded.", StatusCodes.Status404NotFound);

    public static readonly Error UploadFailed =
        new("Document.UploadFailed", "We couldn't upload the file. Please try again.", StatusCodes.Status503ServiceUnavailable);

    public static Error InvalidType(string allowed) =>
        new("Document.InvalidType", $"Only {allowed} files are allowed", StatusCodes.Status400BadRequest)
        {
            Data = new Dictionary<string, object?> { ["allowed"] = allowed }
        };

    public static Error TooLarge(int maxSizeMb) =>
        new("Document.TooLarge", $"File size must not exceed {maxSizeMb} MB", StatusCodes.Status400BadRequest)
        {
            Data = new Dictionary<string, object?> { ["maxSizeMb"] = maxSizeMb }
        };
}
