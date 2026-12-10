namespace CorporateOnboarding.Api.Helpers;

public static class FileInspector
{
    public const string Pdf = "pdf";
    public const string Jpeg = "jpg";
    public const string Png = "png";

    private static ReadOnlySpan<byte> PdfSignature => "%PDF-"u8;
    private static ReadOnlySpan<byte> PngSignature => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    private static ReadOnlySpan<byte> JpegSignature => [0xFF, 0xD8, 0xFF];

    public static string? DetectKind(ReadOnlySpan<byte> content)
    {
        if (content.StartsWith(PdfSignature)) return Pdf;
        if (content.StartsWith(PngSignature)) return Png;
        if (content.StartsWith(JpegSignature)) return Jpeg;
        return null;
    }

    public static string? KindOfExtension(string extension) => extension.ToLowerInvariant() switch
    {
        ".pdf" => Pdf,
        ".jpg" or ".jpeg" => Jpeg,
        ".png" => Png,
        _ => null
    };

    public static string ContentTypeOf(string kind) => kind switch
    {
        Pdf => "application/pdf",
        Jpeg => "image/jpeg",
        Png => "image/png",
        _ => "application/octet-stream"
    };

    public static string Describe(IEnumerable<string> extensions)
    {
        var names = extensions
            .Select(KindOfExtension)
            .OfType<string>()
            .Distinct()
            .OrderBy(kind => kind switch { Pdf => 0, Jpeg => 1, _ => 2 })
            .Select(kind => kind.ToUpperInvariant())
            .ToArray();

        return names.Length switch
        {
            0 => string.Empty,
            1 => names[0],
            _ => $"{string.Join(", ", names[..^1])} or {names[^1]}"
        };
    }
}
