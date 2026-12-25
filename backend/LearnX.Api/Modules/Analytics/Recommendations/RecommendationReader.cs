using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Reads the recommendations of a student, the most important first.</summary>
public sealed class RecommendationReader(NpgsqlDataSource db, StudentContext studentContext)
{
    /// <summary>The student's recommendations with links to study material.</summary>
    public async Task<List<RecommendationDto>> LoadAsync(int me, int? courseId, string? status, int? id)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = (
            await conn.QueryAsync<(
                int Id, int CourseId, int TopicId, string TopicName, string Type, string Priority,
                string Reason, string Status, DateTime CreatedAt
            )>(
                """
                SELECT r.id, r.course_id, r.topic_id, t.name, r.rec_type, r.priority, r.reason, r.status,
                    r.created_at
                FROM recommendations r JOIN course_topics t ON t.id = r.topic_id
                WHERE r.student_id = @me AND (@courseId::int IS NULL OR r.course_id = @courseId)
                  AND (@status::text IS NULL OR r.status = @status)
                  AND (@id::int IS NULL OR r.id = @id)
                ORDER BY CASE r.priority WHEN 'HIGH' THEN 0 WHEN 'MEDIUM' THEN 1 ELSE 2 END, r.created_at DESC,
                    r.id
                LIMIT 30
                """,
                new { me, courseId, status, id }
            )
        ).ToList();
        var lang = await studentContext.LanguageAsync(me);
        var list = new List<RecommendationDto>();
        foreach (var r in rows)
            list.Add(
                new(
                    r.Id,
                    r.CourseId,
                    r.TopicId,
                    r.TopicName,
                    r.Type,
                    r.Priority,
                    r.Reason,
                    r.Status,
                    await studentContext.ResourcesAsync(r.TopicId, lang),
                    r.CreatedAt
                )
            );
        return list;
    }

    /// <summary>When the student last closed each kind of advice (done or "not now"), per topic.</summary>
    public async Task<Dictionary<(int TopicId, string Type), DateTime>> ClosedAtAsync(int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<(int TopicId, string Type, DateTime ClosedAt)>(
            """
            SELECT topic_id, rec_type, max(done_at) FROM recommendations
            WHERE student_id = @studentId AND status <> 'NEW' AND done_at IS NOT NULL
            GROUP BY topic_id, rec_type
            """,
            new { studentId }
        );
        return rows.ToDictionary(r => (r.TopicId, r.Type), r => r.ClosedAt);
    }
}

/// <summary>One recommendation, as the browser sees it.</summary>
public sealed record RecommendationDto(
    int Id, int CourseId, int TopicId, string TopicName, string Type, string Priority, string Reason,
    string Status, IReadOnlyList<LearningResource> Resources, DateTime CreatedAt
);
