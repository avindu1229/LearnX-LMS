using System.Text.RegularExpressions;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Searches the PUBLISHED materials of a course with PostgreSQL full-text search. It also works for Sinhala.
/// </summary>
public sealed partial class CourseSearch(NpgsqlDataSource db)
{
    /// <summary>Words of the question as an OR query: "what is photosynthesis" → what | is | photosynthesis.</summary>
    public static string? ToQuery(string text)
    {
        var words = WordRegex()
            .Matches(text.ToLowerInvariant())
            .Select(m => m.Value)
            .Where(w => w.Length > 2)
            .Distinct()
            .Take(20)
            .ToList();
        return words.Count == 0 ? null : string.Join(" | ", words);
    }

    /// <summary>Finds the parts of the course materials that fit the question best. With a student: only their open months.
    /// Without a course: all published courses, so then a student is needed.</summary>
    public async Task<IReadOnlyList<SearchHit>> SearchAsync(
        int? courseId, string question, int? topicId, int? studentId, int max = 5
    )
    {
        var q = ToQuery(question);
        if (q is null)
            return [];
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<SearchHit>(
                """
                SELECT s.id AS section_id, s.course_id, s.material_id, m.title AS material_title, s.page_number,
                    s.section_text
                FROM material_sections s
                JOIN course_materials m ON m.id = s.material_id AND m.status = 'PUBLISHED'
                JOIN courses c ON c.id = s.course_id
                WHERE (s.course_id = @courseId
                        OR (@courseId::int IS NULL AND @studentId::int IS NOT NULL AND c.status = 'PUBLISHED'))
                  AND (@topicId::int IS NULL OR s.topic_id = @topicId)
                  AND (@studentId::int IS NULL OR can_open_topic(@studentId, m.topic_id))
                  AND s.search_vector @@ to_tsquery('simple', @q)
                ORDER BY ts_rank(s.search_vector, to_tsquery('simple', @q)) DESC
                LIMIT @max
                """,
                new { courseId, topicId, studentId, q, max }
            )
        ).AsList();
    }

    /// <summary>Finds the words in a text.</summary>
    [GeneratedRegex(@"[\p{L}\p{M}\p{N}]+")]
    private static partial Regex WordRegex();
}
