namespace LearnX.Api.Common.Files;

/// <summary>What an upload is for. Every category has its own rules.</summary>
public enum FileCategory
{
    Material,
    PastPaper,
    Submission,
    PaymentSlip,
}

/// <summary>
/// WHAT may be uploaded, per category (API_CONTRACT.md §1.6). To allow a new file type or change a size
/// limit, change ONLY this file. Remember nginx (frontend/nginx.conf, client_max_body_size) must allow
/// the biggest size too.
/// </summary>
public static class FileRules
{
    /// <summary>One megabyte in bytes.</summary>
    private const long MB = 1024 * 1024;

    /// <summary>The allowed file endings and the largest size.</summary>
    public sealed record Rule(long MaxBytes, IReadOnlyList<string> Extensions);

    /// <summary>The rules of each category.</summary>
    public static readonly IReadOnlyDictionary<FileCategory, Rule> ByCategory = new Dictionary<FileCategory, Rule>
    {
        [FileCategory.Material] = new(25 * MB, [".pdf", ".docx", ".pptx", ".txt", ".md"]),
        [FileCategory.PastPaper] = new(20 * MB, [".pdf"]),
        [FileCategory.Submission] = new(10 * MB, [".pdf", ".jpg", ".jpeg", ".png"]),
        [FileCategory.PaymentSlip] = new(5 * MB, [".pdf", ".jpg", ".jpeg", ".png"]),
    };

    /// <summary>The MIME type we SAVE and send back. We never trust the type the browser sends.</summary>
    public static readonly IReadOnlyDictionary<string, string> ContentTypes = new Dictionary<string, string>
    {
        [".pdf"] = "application/pdf",
        [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        [".pptx"] = "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        [".txt"] = "text/plain; charset=utf-8",
        [".md"] = "text/markdown; charset=utf-8",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".png"] = "image/png",
    };

    /// <summary>Database value for a category: Material → "MATERIAL", PastPaper → "PAST_PAPER".</summary>
    public static string ToDb(FileCategory category) =>
        category switch
        {
            FileCategory.Material => "MATERIAL",
            FileCategory.PastPaper => "PAST_PAPER",
            FileCategory.Submission => "SUBMISSION",
            FileCategory.PaymentSlip => "PAYMENT_SLIP",
            _ => throw new ArgumentOutOfRangeException(nameof(category)),
        };

    /// <summary>
    /// Magic bytes: the first bytes of a real file of that type. A virus renamed to "notes.pdf"
    /// does not start with "%PDF", so it is rejected even though its name looks fine.
    /// </summary>
    public static bool SignatureMatches(string extension, ReadOnlySpan<byte> head) =>
        extension switch
        {
            ".pdf" => head.StartsWith("%PDF-"u8),
            ".docx" or ".pptx" => head.StartsWith(new byte[] { 0x50, 0x4B, 0x03, 0x04 }), // ZIP ("PK..")
            ".jpg" or ".jpeg" => head.StartsWith(new byte[] { 0xFF, 0xD8, 0xFF }),
            ".png" => head.StartsWith(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }),
            ".txt" or ".md" => IsPlainText(head),
            _ => false,
        };

    /// <summary>Text files have no signature: accept them if the start is valid UTF-8 with no NUL bytes (binary files have many).</summary>
    private static bool IsPlainText(ReadOnlySpan<byte> head)
    {
        if (head.Contains((byte)0))
            return false;
        // A multi-byte character may be cut at the end of the sample; ignore up to 3 trailing bytes.
        for (var cut = 0; cut <= Math.Min(3, head.Length); cut++)
            if (System.Text.Unicode.Utf8.IsValid(head[..^cut]))
                return true;
        return false;
    }
}
