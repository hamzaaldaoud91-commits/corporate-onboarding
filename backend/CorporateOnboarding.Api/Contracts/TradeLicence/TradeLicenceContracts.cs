namespace CorporateOnboarding.Api.Contracts.TradeLicence;

public sealed record SaveTradeLicenceRequest(
    string LicenceNumber,
    string LegalType,
    DateOnly? IssueDate,
    DateOnly? ExpiryDate);

public sealed record TradeLicenceResponse(
    string? LicenceNumber,
    string? LegalType,
    DateOnly? IssueDate,
    DateOnly? ExpiryDate,
    bool IsLocked,
    DocumentResponse? File);

public sealed record TradeLicenceOcrResponse(
    bool Succeeded,
    string? LicenceNumber,
    string? LegalType,
    DateOnly? IssueDate,
    DateOnly? ExpiryDate);

public sealed record TradeLicenceUploadResponse(DocumentResponse Document, TradeLicenceOcrResponse Ocr);
