using LearnX.Api.Common.Engagement;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Closes an exam attempt: when the student submits, or when the time is over.</summary>
public sealed class AttemptCloser(
    NpgsqlDataSource db, IEngagementService engagement, ILogger<AssessmentStore> logger,
    AssessmentStore assessmentStore
)
{
    /// <summary>Seconds after expiry in which a save or submit is still accepted (slow networks).</summary>
    public const int GraceSeconds = 30;

    /// <summary>
    /// Closes an IN_PROGRESS attempt (SUBMITTED by the student or AUTO_SUBMITTED by the timer), marks objective answers,
    /// gives 0 to unanswered written questions and creates the DRAFT result. Safe to call twice: the second call does nothing.
    /// </summary>
    public async Task<bool> FinalizeAsync(int attemptId, bool automatic)
    {
        ClosedAttempt? closed;
        await using (var conn = await db.OpenConnectionAsync())
        await using (var tx = await conn.BeginTransactionAsync())
        {
            closed = await CloseAttemptAsync(conn, tx, attemptId, automatic ? "AUTO_SUBMITTED" : "SUBMITTED");
            if (closed is null)
                return false; // somebody else already closed it
            await ResultCalculator.MarkAnswersAsync(conn, tx, attemptId, closed.ExamId);
            await conn.ExecuteAsync(
                """
                INSERT INTO results (attempt_id, total_marks)
                SELECT @attemptId, COALESCE(sum(marks), 0) FROM exam_questions WHERE exam_id = @ExamId
                """,
                new { attemptId, closed.ExamId },
                tx
            );
            await ResultCalculator.RecomputeAsync(conn, tx, attemptId);
            await conn.ExecuteAsync(
                "INSERT INTO attempt_events (attempt_id, event_type) VALUES (@attemptId, @type)",
                new { attemptId, type = automatic ? "AUTO_SUBMIT" : "SUBMIT" },
                tx
            );
            await tx.CommitAsync();
        }
        await GiveExamXpAsync(attemptId, closed);
        return true;
    }

    /// <summary>Changes the status only if the exam is still running. Returns null if it was already closed.</summary>
    private static Task<ClosedAttempt?> CloseAttemptAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int attemptId, string status
    ) =>
        conn.QuerySingleOrDefaultAsync<ClosedAttempt>(
            """
            UPDATE exam_attempts a SET status = @status, submitted_at = now()
            WHERE a.id = @attemptId AND a.status = 'IN_PROGRESS'
            RETURNING a.exam_id, a.student_id, (SELECT e.course_id FROM exams e WHERE e.id = a.exam_id) AS course_id
            """,
            new { attemptId, status },
            tx
        );

    /// <summary>Gives XP for finishing an exam. If this fails, the exam itself is still saved.</summary>
    private async Task GiveExamXpAsync(int attemptId, ClosedAttempt attempt)
    {
        try
        {
            await engagement.RecordActivityAsync(
                attempt.StudentId, LearningActivity.ExamSubmitted, "EXAM_ATTEMPT", attemptId,
                attempt.CourseId
            );
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Engagement failed for attempt {AttemptId}", attemptId);
        }
    }

    /// <summary>Auto-submits every attempt whose time (plus the grace period) has run out. Called by the background job.</summary>
    public async Task<int> FinalizeExpiredAsync()
    {
        int[] ids;
        await using (var conn = await db.OpenConnectionAsync())
            ids = (
                await conn.QueryAsync<int>(
                    "SELECT id FROM exam_attempts WHERE status = 'IN_PROGRESS' AND expires_at + make_interval(secs => @GraceSeconds) < now() LIMIT 500",
                    new { GraceSeconds }
                )
            ).ToArray();
        var n = 0;
        foreach (var id in ids)
            if (await FinalizeAsync(id, automatic: true))
                n++;
        return n;
    }

    /// <summary>If the attempt's time is over, auto-submit it first (used whenever a student opens or saves it).</summary>
    public async Task<AttemptRow?> RefreshAsync(AttemptRow attempt)
    {
        if (attempt.Status == "IN_PROGRESS" && DateTime.UtcNow > attempt.ExpiresAt.AddSeconds(GraceSeconds))
        {
            await FinalizeAsync(attempt.Id, automatic: true);
            return await assessmentStore.AttemptAsync(attempt.Id);
        }
        return attempt;
    }
}

public sealed class ClosedAttempt
{
    public int ExamId { get; init; }
    public int StudentId { get; init; }
    public int CourseId { get; init; }
}
