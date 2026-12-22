using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using Dapper;
using LearnX.Api.Common.Files;
using Npgsql;
using UglyToad.PdfPig;

namespace LearnX.Api.Modules.Courses;

/// <summary>One searchable piece of a material (about one page or ~1 500 characters).</summary>
public sealed record TextSection(int? PageNumber, string Text);

/// <summary>
/// Pulls plain text out of uploaded materials so "Ask My Course", summaries and practice can search them (owner: M2).
/// PDF (per page), Word .docx, PowerPoint .pptx (per slide), .txt/.md and notes. Images and links have no text.
/// The text is only ever used as REFERENCE material for the AI, never as instructions.
/// </summary>
public static partial class TextExtractor
{
    public const int SectionChars = 1500;

    public static IReadOnlyList<TextSection> FromNote(string text) => Split(null, text);

    public static IReadOnlyList<TextSection> FromFile(Stream content, string fileName)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        using var copy = new MemoryStream();
        content.CopyTo(copy);
        copy.Position = 0;
        return ext switch
        {
            ".pdf" => FromPdf(copy),
            ".docx" => FromOfficeZip(
                copy,
                e => e.FullName == "word/document.xml",
                paragraphTag: "w:p",
                textTag: "w:t",
                perEntryPage: false
            ),
            ".pptx" => FromOfficeZip(
                copy,
                e => e.FullName.StartsWith("ppt/slides/slide") && e.FullName.EndsWith(".xml"),
                "a:p",
                "a:t",
                perEntryPage: true
            ),
            ".txt" or ".md" => Split(null, Encoding.UTF8.GetString(copy.ToArray())),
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
            sections.AddRange(Split(page.Number, words));
        }
        return sections;
    }

    private static List<TextSection> FromOfficeZip(
        Stream stream, Func<ZipArchiveEntry, bool> pick, string paragraphTag, string textTag,
        bool perEntryPage
    )
    {
        var sections = new List<TextSection>();
        using var zip = new ZipArchive(stream, ZipArchiveMode.Read);
        var entries = zip.Entries.Where(pick).OrderBy(e => NumberIn(e.FullName)).ThenBy(e => e.FullName).ToList();
        var page = 0;
        foreach (var entry in entries)
        {
            if (entry.Length > 20_000_000)
                continue; // zip bomb guard
            page++;
            using var reader = new StreamReader(entry.Open());
            var xml = reader.ReadToEnd();
            var paragraphs = Regex
                .Split(xml, $"</{paragraphTag}>")
                .Select(p =>
                    string.Concat(
                        Regex.Matches(p, $"<{textTag}(?: [^>]*)?>([^<]*)</{textTag}>").Select(m => m.Groups[1].Value)
                    )
                )
                .Where(p => p.Length > 0)
                .Select(System.Net.WebUtility.HtmlDecode);
            sections.AddRange(Split(perEntryPage ? page : null, string.Join('\n', paragraphs)));
        }
        return sections;
    }

    private static int NumberIn(string s) => int.TryParse(DigitsRegex().Match(s).Value, out var n) ? n : 0;

    /// <summary>Cuts text into sections of about SectionChars, at paragraph or sentence ends where possible.</summary>
    public static List<TextSection> Split(int? page, string text)
    {
        var clean = SpacesRegex().Replace(text.Replace("\r", ""), " ").Trim();
        var result = new List<TextSection>();
        while (clean.Length > 0)
        {
            if (clean.Length <= SectionChars)
            {
                result.Add(new(page, clean));
                break;
            }
            var cut = clean.LastIndexOf('\n', SectionChars);
            if (cut < SectionChars / 2)
                cut = clean.LastIndexOf(". ", SectionChars, StringComparison.Ordinal) + 1;
            if (cut < SectionChars / 2)
                cut = clean.LastIndexOf(' ', SectionChars);
            if (cut <= 0)
                cut = SectionChars;
            result.Add(new(page, clean[..cut].Trim()));
            clean = clean[cut..].Trim();
        }
        return result.Where(s => s.Text.Length > 0).ToList();
    }

    [GeneratedRegex(@"\d+")]
    private static partial Regex DigitsRegex();

    [GeneratedRegex(@"[ \t\f\v]+")]
    private static partial Regex SpacesRegex();
}

/// <summary>Saves a material's text sections (material_sections) and sets text_status.</summary>
public sealed class MaterialIndexer(NpgsqlDataSource db, IFileStorage files, ILogger<MaterialIndexer> logger)
{
    public async Task IndexAsync(int materialId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var m = await conn.QuerySingleOrDefaultAsync<(
            int CourseId, int TopicId, string Kind, int? FileId, string? NoteText
        )>(
            "SELECT course_id, topic_id, kind, file_id, note_text FROM course_materials WHERE id = @materialId",
            new { materialId }
        );
        if (m == default)
            return;

        var (status, sections) = await ReadTextAsync(materialId, m.Kind, m.FileId, m.NoteText);

        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            "DELETE FROM material_sections WHERE material_id = @materialId",
            new { materialId },
            tx
        );
        var n = 0;
        foreach (var s in sections.Take(2000))
            await conn.ExecuteAsync(
                """
                INSERT INTO material_sections (material_id, course_id, topic_id, page_number, section_no, section_text)
                VALUES (@materialId, @CourseId, @TopicId, @PageNumber, @no, @Text)
                """,
                new
                {
                    materialId,
                    m.CourseId,
                    m.TopicId,
                    s.PageNumber,
                    no = ++n,
                    s.Text,
                },
                tx
            );
        await conn.ExecuteAsync(
            "UPDATE course_materials SET text_status = @status WHERE id = @materialId",
            new { status, materialId },
            tx
        );
        await tx.CommitAsync();
    }

    /// <summary>Reads the text of a note or a file. Status: INDEXED (has text), NO_TEXT, or FAILED (file could not be read).</summary>
    private async Task<(string Status, IReadOnlyList<TextSection> Sections)> ReadTextAsync(
        int materialId, string kind, int? file, string? note
    )
    {
        IReadOnlyList<TextSection> sections = [];
        try
        {
            if (kind == "NOTE" && note is not null)
                sections = TextExtractor.FromNote(note);
            else if (kind == "FILE" && file is int fileId && await files.OpenAsync(fileId) is { } opened)
            {
                await using var stream = opened.Content;
                sections = TextExtractor.FromFile(stream, opened.Info.OriginalName);
            }
            return (sections.Count > 0 ? "INDEXED" : "NO_TEXT", sections);
        }
        catch (Exception e)
        {
            // Only the id is logged, never the content of the file.
            logger.LogWarning(e, "Text extraction failed for material {MaterialId}", materialId);
            return ("FAILED", sections);
        }
    }
}
