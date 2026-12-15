using System.Text;
using LearnX.Api.Common.Files;

namespace LearnX.Tests.Common;

/// <summary>Upload rules: the real first bytes of a file must match its extension (API_CONTRACT.md §1.6).</summary>
public class FileRulesTests
{
    [Fact]
    public void Real_pdf_is_accepted() =>
        Assert.True(FileRules.SignatureMatches(".pdf", Encoding.ASCII.GetBytes("%PDF-1.7\n...")));

    [Fact]
    public void Program_renamed_to_pdf_is_rejected() =>
        Assert.False(FileRules.SignatureMatches(".pdf", "MZ\x90\0"u8.ToArray())); // "MZ" = Windows .exe

    [Fact]
    public void Docx_and_pptx_must_be_zip_files()
    {
        byte[] zip = [0x50, 0x4B, 0x03, 0x04, 0x14, 0x00];
        Assert.True(FileRules.SignatureMatches(".docx", zip));
        Assert.True(FileRules.SignatureMatches(".pptx", zip));
        Assert.False(FileRules.SignatureMatches(".docx", Encoding.ASCII.GetBytes("%PDF-1.4")));
    }

    [Fact]
    public void Png_and_jpeg_signatures()
    {
        Assert.True(FileRules.SignatureMatches(".png", [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00]));
        Assert.True(FileRules.SignatureMatches(".jpg", [0xFF, 0xD8, 0xFF, 0xE0]));
        Assert.False(FileRules.SignatureMatches(".png", [0xFF, 0xD8, 0xFF, 0xE0]));
    }

    [Fact]
    public void Text_files_allow_sinhala_but_not_binary()
    {
        Assert.True(FileRules.SignatureMatches(".txt", Encoding.UTF8.GetBytes("ප්‍රභාසංශ්ලේෂණය - photosynthesis")));
        Assert.True(FileRules.SignatureMatches(".md", Encoding.UTF8.GetBytes("# Notes\n- point")));
        Assert.False(FileRules.SignatureMatches(".txt", [0x00, 0x01, 0x02, 0x03]));
    }

    [Fact]
    public void Text_cut_in_the_middle_of_a_sinhala_letter_is_still_text()
    {
        var bytes = Encoding.UTF8.GetBytes("ගණිතය");
        Assert.True(FileRules.SignatureMatches(".txt", bytes[..^1]));
    }

    [Theory]
    [InlineData(FileCategory.Material, ".pptx", true)]
    [InlineData(FileCategory.Material, ".jpg", false)]
    [InlineData(FileCategory.PastPaper, ".docx", false)]
    [InlineData(FileCategory.PaymentSlip, ".png", true)]
    public void Allowed_extensions_per_category(FileCategory category, string extension, bool allowed) =>
        Assert.Equal(allowed, FileRules.ByCategory[category].Extensions.Contains(extension));

    [Fact]
    public void Material_limit_is_25_mb() =>
        Assert.Equal(25L * 1024 * 1024, FileRules.ByCategory[FileCategory.Material].MaxBytes);

    [Theory]
    [InlineData("notes.pdf", "notes.pdf")]
    [InlineData("../../etc/passwd", "passwd")]
    [InlineData("C:\\Users\\me\\week 1.docx", "week 1.docx")]
    [InlineData("  ", "file")]
    public void Original_name_keeps_only_the_file_name(string input, string expected) =>
        Assert.Equal(expected, LocalFileStorage.CleanName(input));

    [Fact]
    public void Category_names_match_the_database() =>
        Assert.Equal("PAST_PAPER", FileRules.ToDb(FileCategory.PastPaper));
}
