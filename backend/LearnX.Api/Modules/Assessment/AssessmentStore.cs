using System.Text.Json;
using Dapper;
using LearnX.Api.Common.Engagement;
using Npgsql;

namespace LearnX.Api.Modules.Assessment;

/// <summary>
/// Shared database work for exams and attempts (Module 3). The most important part is <see cref="FinalizeAsync"/>:
/// it closes an attempt, marks every objective answer and creates a DRAFT result in one transaction.
/// </summary>
public sealed class AssessmentStore(NpgsqlDataSource db, IEngagementService engagement, ILogger<AssessmentStore> logger)
{
    /// <summary>Seconds after expiry in which a save or submit is still accepted (slow networks).</summary>
    public const int GraceSeconds = 30;

    public const string ExamSelect = """
        SELECT e.id, e.course_id, c.title AS course_title, c.lecturer_id, e.title, e.description, e.instructions, e.exam_type,
               e.duration_minutes, e.allowed_attempts, e.shuffle_questions, e.shuffle_options, e.allow_handwritten_upload,
               e.pass_percentage, e.starts_at, e.ends_at, e.status, e.cancel_reason, e.created_at,
               (SELECT count(*)::int FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count,
               COALESCE((SELECT sum(eq.marks) FROM exam_questions eq WHERE eq.exam_id = e.id), 0) AS total_marks,
               COALESCE((SELECT array_agg(DISTINCT q.topic_id) FROM exam_questions eq JOIN questions q ON q.id = eq.question_id
                         WHERE eq.exam_id = e.id), '{}')::integer[] AS topic_ids
        FROM exams e JOIN courses c ON c.id = e.course_id
        """;

    private const string AttemptSelect = """
        SELECT id, exam_id, student_id, attempt_no, started_at, expires_at, submitted_at, status,
               question_order::text AS question_order, option_order::text AS option_order
        FROM exam_attempts
        """;

    public async Task<ExamRow?> ExamAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<ExamRow>(ExamSelect + " WHERE e.id = @id", new { id });
    }

    public async Task<AttemptRow?> AttemptAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<AttemptRow>(AttemptSelect + " WHERE id = @id", new { id });
    }

    public async Task<AttemptRow?> OpenAttemptAsync(int examId, int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<AttemptRow>(
            AttemptSelect + " WHERE exam_id = @examId AND student_id = @studentId AND status = 'IN_PROGRESS'",
            new { examId, studentId }
        );
    }

    /// <summary>
    /// Closes an IN_PROGRESS attempt (SUBMITTED by the student or AUTO_SUBMITTED by the timer), marks objective answers,
    /// gives 0 to unanswered written questions and creates the DRAFT result. Safe to call twice: the second call does nothing.
    /// </summary>
    public async Task<bool> FinalizeAsync(int attemptId, bool automatic)
    {
        ClosedRow? closed;
        await using (var conn = await db.OpenConnectionAsync())
        await using (var tx = await conn.BeginTransactionAsync())
        {
            closed = await CloseAttemptAsync(conn, tx, attemptId, automatic ? "AUTO_SUBMITTED" : "SUBMITTED");
            if (closed is null)
                return false; // somebody else already closed it
            await MarkAnswersAsync(conn, tx, attemptId, closed.ExamId);
            await conn.ExecuteAsync(
                """
                INSERT INTO results (attempt_id, total_marks)
                SELECT @attemptId, COALESCE(sum(marks), 0) FROM exam_questions WHERE exam_id = @ExamId
                """,
                new { attemptId, closed.ExamId },
                tx
            );
            await RecomputeAsync(conn, tx, attemptId);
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
    private static Task<ClosedRow?> CloseAttemptAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int attemptId, string status
    ) =>
        conn.QuerySingleOrDefaultAsync<ClosedRow>(
            """
            UPDATE exam_attempts a SET status = @status, submitted_at = now()
            WHERE a.id = @attemptId AND a.status = 'IN_PROGRESS'
            RETURNING a.exam_id, a.student_id, (SELECT e.course_id FROM exams e WHERE e.id = a.exam_id) AS course_id
            """,
            new { attemptId, status },
            tx
        );

    /// <summary>Marks MCQ, true/false and fill-in answers now. Written answers wait for the lecturer.</summary>
    private static async Task MarkAnswersAsync(NpgsqlConnection conn, NpgsqlTransaction tx, int attemptId, int examId)
    {
        var answers = await conn.QueryAsync<MarkingRow>(
            """
            SELECT aa.question_id, q.question_type, eq.marks AS max_marks, aa.selected_option_id, aa.answer_text,
                   q.correct_answer, q.accepted_answers::text AS accepted_answers,
                   (SELECT o.id FROM question_options o
                    WHERE o.question_id = q.id AND o.is_correct LIMIT 1) AS correct_option_id
            FROM attempt_answers aa
            JOIN questions q ON q.id = aa.question_id
            JOIN exam_questions eq ON eq.exam_id = @examId AND eq.question_id = q.id
            WHERE aa.attempt_id = @attemptId
            """,
            new { attemptId, examId },
            tx
        );
        foreach (var a in answers)
        {
            var marks = AssessmentRules.AutoMark(
                a.QuestionType, a.MaxMarks, a.SelectedOptionId, a.CorrectOptionId, a.AnswerText, a.CorrectAnswer,
                AssessmentRules.ParseList(a.AcceptedAnswers)
            );
            // A written question left empty gets 0 at once, so the lecturer only marks real answers.
            if (marks is null && string.IsNullOrWhiteSpace(a.AnswerText))
                marks = 0;
            if (marks is null)
                continue;
            await conn.ExecuteAsync(
                """
                UPDATE attempt_answers SET auto_marks = @marks, marks_awarded = @marks
                WHERE attempt_id = @attemptId AND question_id = @QuestionId
                """,
                new { marks, attemptId, a.QuestionId },
                tx
            );
        }
    }

    /// <summary>Gives XP for finishing an exam. If this fails, the exam itself is still saved.</summary>
    private async Task GiveExamXpAsync(int attemptId, ClosedRow attempt)
    {
        try
        {
            await engagement.RecordActivityAsync(
                attempt.StudentId, LearningActivity.ExamSubmitted, "EXAM_ATTEMPT", attemptId, attempt.CourseId
            );
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Engagement failed for attempt {AttemptId}", attemptId);
        }
    }

    /// <summary>Recalculates score, percentage and objective counts of the attempt's result from the answer rows.</summary>
    public static Task RecomputeAsync(NpgsqlConnection conn, NpgsqlTransaction tx, int attemptId) =>
        conn.ExecuteAsync(
            """
            UPDATE results r SET
                score = s.score,
                percentage = CASE WHEN r.total_marks > 0 THEN round(100 * s.score / r.total_marks, 2) ELSE 0 END,
                objective_correct = s.correct,
                objective_incorrect = s.incorrect,
                updated_at = now()
            FROM (SELECT COALESCE(sum(aa.marks_awarded), 0) AS score,
                         count(*) FILTER (WHERE q.question_type IN ('MCQ','TRUE_FALSE','FILL_BLANK') AND aa.auto_marks > 0)::int AS correct,
                         count(*) FILTER (WHERE q.question_type IN ('MCQ','TRUE_FALSE','FILL_BLANK') AND COALESCE(aa.auto_marks, 0) = 0)::int AS incorrect
                  FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id WHERE aa.attempt_id = @attemptId) s
            WHERE r.attempt_id = @attemptId
            """,
            new { attemptId },
            tx
        );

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
            return await AttemptAsync(attempt.Id);
        }
        return attempt;
    }

    public static List<int> QuestionOrder(AttemptRow a) => JsonSerializer.Deserialize<List<int>>(a.QuestionOrder) ?? [];

    public static Dictionary<int, List<int>> OptionOrder(AttemptRow a) =>
        (JsonSerializer.Deserialize<Dictionary<string, List<int>>>(a.OptionOrder) ?? []).ToDictionary(
            kv => int.Parse(kv.Key),
            kv => kv.Value
        );

    private sealed class ClosedRow
    {
        public int ExamId { get; init; }
        public int StudentId { get; init; }
        public int CourseId { get; init; }
    }

    private sealed class MarkingRow
    {
        public int QuestionId { get; init; }
        public string QuestionType { get; init; } = "";
        public decimal MaxMarks { get; init; }
        public int? SelectedOptionId { get; init; }
        public string? AnswerText { get; init; }
        public string? CorrectAnswer { get; init; }
        public string? AcceptedAnswers { get; init; }
        public int? CorrectOptionId { get; init; }
    }
}

/// <summary>Every minute, closes attempts whose time ran out (the student closed the browser, lost power, ...).</summary>
public sealed class AttemptExpiryService(IServiceScopeFactory scopes, ILogger<AttemptExpiryService> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        do
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var n = await scope.ServiceProvider.GetRequiredService<AssessmentStore>().FinalizeExpiredAsync();
                if (n > 0)
                    logger.LogInformation("Auto-submitted {Count} expired exam attempts", n);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Auto-submit job failed; will retry in a minute");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
