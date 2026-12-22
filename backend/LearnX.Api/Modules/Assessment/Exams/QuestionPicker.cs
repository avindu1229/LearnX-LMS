namespace LearnX.Api.Modules.Assessment;

/// <summary>Reads random approved questions from the question bank.</summary>
public static class QuestionPicker
{
    /// <summary>Random approved questions of one difficulty level, inside the chosen topics and types.</summary>
    public static async Task<List<int>> PickRandomAsync(
        NpgsqlConnection conn, int courseId, string level, int count, SuggestInput input
    )
    {
        var ids = await conn.QueryAsync<int>(
            """
            SELECT id FROM questions
            WHERE course_id = @courseId AND status = 'APPROVED' AND difficulty = @level
              AND (@topics::int[] IS NULL OR topic_id = ANY(@topics))
              AND (@types::text[] IS NULL OR question_type = ANY(@types))
            ORDER BY random() LIMIT @count
            """,
            new
            {
                courseId,
                level,
                count,
                topics = input.TopicIds is { Length: > 0 } ? input.TopicIds : null,
                types = input.Types is { Length: > 0 } ? input.Types : null,
            }
        );
        return ids.AsList();
    }

    /// <summary>The full rows of the picked questions, by id.</summary>
    public static async Task<Dictionary<int, QuestionRow>> LoadPickedAsync(NpgsqlConnection conn, List<int> picked)
    {
        var rows = await conn.QueryAsync<QuestionRow>(
            """
            SELECT q.id, q.course_id, q.topic_id, t.name AS topic_name, q.question_type, q.difficulty, q.marks,
                q.language, q.question_text, q.status, q.source, q.version, q.created_by AS created_by_id,
                '' AS created_by_name, q.created_at, q.updated_at
            FROM questions q JOIN course_topics t ON t.id = q.topic_id WHERE q.id = ANY(@picked)
            """,
            new { picked = picked.ToArray() }
        );
        return rows.ToDictionary(q => q.Id);
    }
}
