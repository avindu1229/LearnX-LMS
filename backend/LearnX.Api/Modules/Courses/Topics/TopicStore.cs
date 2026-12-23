namespace LearnX.Api.Modules.Courses;

/// <summary>Reads topics from the database.</summary>
public sealed class TopicStore(NpgsqlDataSource db)
{
    /// <summary>The columns that every topic query reads.</summary>
    private const string TopicColumns = """
        SELECT t.id, t.course_id, t.name, t.description, t.order_no, t.package_id, p.name AS package_name, t.period
        """;

    /// <summary>The topics of a course, in order. With a student: only published materials count, and is_open is about them.</summary>
    public async Task<IReadOnlyList<TopicDto>> TopicsAsync(int courseId, int? studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<TopicDto>(
                TopicColumns
                    + """
                     , (@studentId::int IS NULL OR can_open_topic(@studentId, t.id)) AS is_open,
                       (SELECT count(*)::int FROM course_materials m WHERE m.topic_id = t.id
                          AND (m.status = 'PUBLISHED'
                              OR (@studentId::int IS NULL AND m.status = 'DRAFT'))) AS material_count
                FROM course_topics t LEFT JOIN course_packages p ON p.id = t.package_id
                WHERE t.course_id = @courseId ORDER BY t.order_no, t.id
                """,
                new { courseId, studentId }
            )
        ).AsList();
    }

    /// <summary>One topic, or null.</summary>
    public async Task<TopicDto?> TopicAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<TopicDto>(
            TopicColumns
                + """
                 , true AS is_open,
                   (SELECT count(*)::int FROM course_materials m WHERE m.topic_id = t.id
                       AND m.status <> 'ARCHIVED') AS material_count
            FROM course_topics t LEFT JOIN course_packages p ON p.id = t.package_id WHERE t.id = @id
            """,
            new { id }
        );
    }

    /// <summary>True if anything still points to the topic (materials, questions, flashcards, practice).</summary>
    public async Task<bool> TopicInUseAsync(int topicId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var questions = await conn.ExecuteScalarAsync<bool>(
            """
            SELECT to_regclass('questions') IS NOT NULL
            """
        );
        var sql = """
            SELECT EXISTS (SELECT 1 FROM course_materials WHERE topic_id = @topicId)
                OR EXISTS (SELECT 1 FROM flashcard_sets WHERE topic_id = @topicId)
                OR EXISTS (SELECT 1 FROM practice_sets WHERE topic_id = @topicId)
            """;
        if (questions)
            sql += " OR EXISTS (SELECT 1 FROM questions WHERE topic_id = @topicId)";
        return await conn.ExecuteScalarAsync<bool>(sql, new { topicId });
    }
}
