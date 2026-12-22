using System.Text;
using System.Text.RegularExpressions;
using UglyToad.PdfPig;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Takes the text out of notes, PDF, Word, PowerPoint and text files, so search and the AI can use it.
/// </summary>
public static partial class TextExtractor
{
    public static IReadOnlyList<TextSection> FromNote(string text) => TextSplitter.Split(null, text);

    public static IReadOnlyList<TextSection> FromFile(Stream content, string fileName)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        using var copy = new MemoryStream();
        content.CopyTo(copy);
        copy.Position = 0;
        return ext switch
        {
            ".pdf" => FromPdf(copy),
            ".docx" => OfficeTextReader.FromOfficeZip(
                copy,
                e => e.FullName == "word/document.xml",
                paragraphTag: "w:p",
                textTag: "w:t",
                perEntryPage: false
            ),
            ".pptx" => OfficeTextReader.FromOfficeZip(
                copy,
                e => e.FullName.StartsWith("ppt/slides/slide") && e.FullName.EndsWith(".xml"),
                "a:p",
                "a:t",
                perEntryPage: true
            ),
            ".txt" or ".md" => TextSplitter.Split(null, Encoding.UTF8.GetString(copy.ToArray())),
            _ => [],
        };
    }

    private static List<TextSection> FromPdf(Stream stream)
    {
        var sections = new List<TextSection>();
        using var pdf = PdfDocument.Open(stream);
        foreach (var page in pdf.GetPages())
        {
            var words = string.Join(' ', page.GetWords().Select(w => w.Text));
            sections.AddRange(TextSplitter.Split(page.Number, words));
        }
        return sections;
    }

    public static int NumberIn(string s) => int.TryParse(DigitsRegex().Match(s).Value, out var n) ? n : 0;

    [GeneratedRegex(@"\d+")]
    private static partial Regex DigitsRegex();
}
