namespace LearnX.Api.Modules.Assessment;

/// <summary>The first step of closing an attempt: change its status, only once.</summary>
public static class AttemptCloseSteps
{
    /// <summary>Changes the status only if the exam is still running. Returns null if it was already closed.</summary>
    public static Task<ClosedAttempt?> CloseAttemptAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int attemptId, string status
    ) =>
        conn.QuerySingleOrDefaultAsync<ClosedAttempt>(
            """
            UPDATE exam_attempts a SET status = @status, submitted_at = now()
            WHERE a.id = @attemptId AND a.status = 'IN_PROGRESS'
            RETURNING a.exam_id, a.student_id,
                (SELECT e.course_id FROM exams e WHERE e.id = a.exam_id) AS course_id
            """,
            new { attemptId, status },
            tx
        );
}

/// <summary>Which exam, student and course the closed attempt belongs to.</summary>
public sealed class ClosedAttempt
{
    public int ExamId { get; init; }
    public int StudentId { get; init; }
    public int CourseId { get; init; }
}
