namespace CorporateOnboarding.Api.Contracts.Documents;

public sealed record DocumentResponse(
    Guid Id,
    string DocumentType,
    string FileName,
    string ContentType,
    long SizeBytes,
    DateTime UploadedAt);
