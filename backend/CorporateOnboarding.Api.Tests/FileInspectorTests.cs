using CorporateOnboarding.Api.Helpers;

namespace CorporateOnboarding.Api.Tests;

public class FileInspectorTests
{
    [Fact]
    public void Detects_the_type_from_the_first_bytes()
    {
        Assert.Equal(FileInspector.Pdf, FileInspector.DetectKind("%PDF-1.7 ..."u8));
        Assert.Equal(FileInspector.Png, FileInspector.DetectKind([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00]));
        Assert.Equal(FileInspector.Jpeg, FileInspector.DetectKind([0xFF, 0xD8, 0xFF, 0xE0]));
        Assert.Null(FileInspector.DetectKind("PK\u0003\u0004 a zip or docx"u8));
    }

    [Theory]
    [InlineData(new[] { ".pdf" }, "PDF")]
    [InlineData(new[] { ".jpg", ".jpeg", ".png" }, "JPG or PNG")]
    [InlineData(new[] { ".pdf", ".jpg", ".jpeg", ".png" }, "PDF, JPG or PNG")]
    public void Describes_the_accepted_types_for_the_message(string[] extensions, string expected) =>
        Assert.Equal(expected, FileInspector.Describe(extensions));
}
