namespace LearnX.Api.Modules.Courses;

/// <summary>Reads all text of one material or one topic for the AI (summaries, practice and flashcards).</summary>
public sealed class MaterialTextReader(NpgsqlDataSource db)
{
    /// <summary>All text of one material or one topic (published only), up to maxChars, for summaries and practice.</summary>
    public async Task<(string Text, IReadOnlyList<SearchHit> Sections)> TextForAsync(
        int? materialId, int? topicId, int maxChars = 12_000
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = (
            await conn.QueryAsync<SearchHit>(
                """
                SELECT s.id AS section_id, s.material_id, m.title AS material_title, s.page_number,
                    s.section_text
                FROM material_sections s
                JOIN course_materials m ON m.id = s.material_id AND m.status = 'PUBLISHED'
                WHERE (@materialId::int IS NOT NULL AND s.material_id = @materialId)
                  OR (@materialId::int IS NULL AND s.topic_id = @topicId)
                ORDER BY s.material_id, s.section_no
                """,
                new { materialId, topicId }
            )
        ).AsList();
        var used = new List<SearchHit>();
        var total = 0;
        foreach (var r in rows)
        {
            if (total + r.SectionText.Length > maxChars && used.Count > 0)
                break;
            used.Add(r);
            total += r.SectionText.Length;
        }
        return (string.Join("\n\n", used.Select(r => r.SectionText)), used);
    }
}
