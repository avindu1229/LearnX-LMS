using System.Text.Json;

namespace LearnX.Api.Modules.Courses;

/// <summary>Reads and saves AI summaries, so the same text is not sent to the AI twice.</summary>
public sealed class SummaryStore(NpgsqlDataSource db)
{
    /// <summary>True when the material (published) or the topic is really part of this course.</summary>
    public async Task<bool> BelongsToCourseAsync(SummaryInput input)
    {
        await using var conn = await db.OpenConnectionAsync();
        var sql = input.MaterialId is not null
            ? """
                SELECT EXISTS (SELECT 1 FROM course_materials
                               WHERE id = @MaterialId AND course_id = @CourseId AND status = 'PUBLISHED')
                """
            : "SELECT EXISTS (SELECT 1 FROM course_topics WHERE id = @TopicId AND course_id = @CourseId)";
        return await conn.ExecuteScalarAsync<bool>(
            sql,
            new { input.MaterialId, input.TopicId, input.CourseId }
        );
    }

    /// <summary>A summary we already made for the same text, length and language; null if there is none.</summary>
    public async Task<(string Summary, string Sources)?> FindSavedAsync(SummaryInput input)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<(string Summary, string Sources)?>(
            """
            SELECT summary, sources::text FROM ai_summaries
            WHERE (material_id = @MaterialId OR topic_id = @TopicId) AND length = @Length
              AND language = @Language
            """,
            new { input.MaterialId, input.TopicId, input.Length, input.Language }
        );
    }

    /// <summary>Keeps the summary, so the next student gets it without using the AI again.</summary>
    public async Task SaveSummaryAsync(SummaryInput input, string summary, List<SourceDto> sources)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            INSERT INTO ai_summaries (material_id, topic_id, length, language, summary, sources)
            VALUES (@MaterialId, @TopicId, @Length, @Language, @summary, @json::jsonb)
            ON CONFLICT DO NOTHING
            """,
            new
            {
                input.MaterialId,
                input.TopicId,
                input.Length,
                input.Language,
                summary,
                json = JsonSerializer.Serialize(sources, WebJson.Options),
            }
        );
    }
}
