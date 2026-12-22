using System.Text.RegularExpressions;

namespace LearnX.Api.Modules.Courses;

/// <summary>Cuts long text into small sections. Small sections make search and AI answers more exact.</summary>
public static partial class TextSplitter
{
    /// <summary>About how many letters one part has.</summary>
    public const int SectionChars = 1500;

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

    /// <summary>Finds many spaces in a row.</summary>
    [GeneratedRegex(@"[ \t\f\v]+")]
    private static partial Regex SpacesRegex();
}
