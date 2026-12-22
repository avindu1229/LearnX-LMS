using System.IO.Compression;
using System.Text.RegularExpressions;

namespace LearnX.Api.Modules.Courses;

/// <summary>Reads Word and PowerPoint files. They are zip files with XML inside.</summary>
public static class OfficeTextReader
{
    /// <summary>Opens the Word or PowerPoint file (it is a zip) and reads the text of every part.</summary>
    public static List<TextSection> FromOfficeZip(
        Stream stream, Func<ZipArchiveEntry, bool> pick, string paragraphTag, string textTag,
        bool perEntryPage
    )
    {
        var sections = new List<TextSection>();
        using var zip = new ZipArchive(stream, ZipArchiveMode.Read);
        var entries = zip
            .Entries.Where(pick)
            .OrderBy(e => TextExtractor.NumberIn(e.FullName))
            .ThenBy(e => e.FullName)
            .ToList();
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
            sections.AddRange(TextSplitter.Split(perEntryPage ? page : null, string.Join('\n', paragraphs)));
        }
        return sections;
    }
}
