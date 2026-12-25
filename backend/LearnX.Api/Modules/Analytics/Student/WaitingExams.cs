namespace LearnX.Api.Modules.Analytics;

/// <summary>Exams that the student finished, but the lecturer has not released the marks yet.</summary>
public sealed class WaitingExams(NpgsqlDataSource db)
{
    /// <summary>The newest first. The mark is never read here, because the student may not see it yet.</summary>
    public async Task<List<WaitingExam>> OfStudentAsync(int studentId, int? courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<WaitingExam>(
            """
            SELECT a.id AS attempt_id, e.title, CASE WHEN e.exam_type = 'QUIZ' THEN 'QUIZ' ELSE 'PAPER' END AS kind,
                a.submitted_at
            FROM exam_attempts a JOIN exams e ON e.id = a.exam_id
            WHERE a.student_id = @studentId AND a.submitted_at IS NOT NULL AND e.status = 'SCHEDULED'
              AND (@courseId::int IS NULL OR e.course_id = @courseId)
              AND NOT EXISTS (SELECT 1 FROM results r WHERE r.attempt_id = a.id AND r.status = 'RELEASED')
              AND EXISTS (SELECT 1 FROM enrollments n WHERE n.student_id = a.student_id
                  AND n.course_id = e.course_id AND n.status = 'ACTIVE')
            ORDER BY a.submitted_at DESC LIMIT 10
            """,
            new { studentId, courseId }
        );
        return rows.AsList();
    }
}

/// <summary>One finished exam without a released mark.</summary>
public sealed class WaitingExam
{
    public int AttemptId { get; init; }
    public string Title { get; init; } = "";
    public string Kind { get; init; } = "";
    public DateTime SubmittedAt { get; init; }
}
