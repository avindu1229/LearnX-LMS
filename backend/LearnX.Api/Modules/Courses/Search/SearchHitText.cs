namespace LearnX.Api.Modules.Courses;

/// <summary>Shows a found section to the AI (numbered text) and to the user (as a source).</summary>
public static class SearchHitText
{
    public static string Numbered(IReadOnlyList<SearchHit> hits) =>
        string.Join(
            "\n\n",
            hits.Select(
                (h, i) =>
                    $"[{i + 1}] ({h.MaterialTitle}{(h.PageNumber is int p ? $", page {p}" : "")})\n{h.SectionText}"
            )
        );

    public static SourceDto ToSource(SearchHit h) =>
        new(
            h.MaterialId,
            h.MaterialTitle,
            h.SectionId,
            h.PageNumber,
            h.SectionText.Length > 300 ? h.SectionText[..297] + "..." : h.SectionText
        );
}
