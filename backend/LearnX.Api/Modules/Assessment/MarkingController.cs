using System.Text.Json;
using Dapper;
using LearnX.Api.Common.Events;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Assessment;

/// <summary>
/// Module 3: marking, results and integrity (API_CONTRACT.md §8.5). Only the lecturer who owns the course.
/// Results go DRAFT → VERIFIED → RELEASED; only RELEASED results are shown to students and to Module 4.
/// </summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class MarkingController(
    NpgsqlDataSource db, CourseAccess access, AssessmentStore store, INotificationService notifications,
    ResultsReleasedPublisher events
) : ControllerBase
{
    /// <summary>Exams of this lecturer with work to do: answers to mark and results waiting to be verified or released.</summary>
    [HttpGet("lecturer/marking-queue")]
    public async Task<IActionResult> Queue()
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync(
            """
            SELECT e.id, e.title, c.title AS course_title,
                   count(DISTINCT a.id) FILTER (WHERE EXISTS (SELECT 1 FROM attempt_answers aa WHERE aa.attempt_id = a.id AND aa.marks_awarded IS NULL))::int AS to_mark,
                   count(DISTINCT r.id) FILTER (WHERE r.status IN ('DRAFT', 'VERIFIED'))::int AS unreleased,
                   count(DISTINCT a.id) FILTER (WHERE a.status <> 'IN_PROGRESS')::int AS submitted
            FROM exams e JOIN courses c ON c.id = e.course_id
            JOIN exam_attempts a ON a.exam_id = e.id LEFT JOIN results r ON r.attempt_id = a.id
            WHERE c.lecturer_id = @me AND a.status <> 'IN_PROGRESS'
            GROUP BY e.id, e.title, c.title
            HAVING count(DISTINCT r.id) FILTER (WHERE r.status IN ('DRAFT', 'VERIFIED')) > 0
            ORDER BY to_mark DESC, e.id DESC LIMIT 10
            """,
            new { me = User.GetUserId() }
        );
        return Ok(
            rows.Select(r => new
            {
                examId = (int)r.id, title = (string)r.title, courseTitle = (string)r.course_title,
                toMark = (int)r.to_mark, unreleased = (int)r.unreleased, submitted = (int)r.submitted,
            })
        );
    }

    [HttpGet("exams/{examId:int}/attempts")]
    public async Task<IActionResult> Attempts(int examId, [FromQuery] string? status)
    {
        if (await OwnExamAsync(examId) is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync(
            """
            SELECT a.id, a.status, a.started_at, a.submitted_at, u.id AS student_id, u.full_name, sp.student_number,
                   COALESCE((SELECT sum(aa.auto_marks) FROM attempt_answers aa WHERE aa.attempt_id = a.id), 0) AS auto_score,
                   (SELECT count(*)::int FROM attempt_answers aa WHERE aa.attempt_id = a.id AND aa.marks_awarded IS NULL) AS pending_manual,
                   r.id AS result_id, r.status AS result_status, r.score
            FROM exam_attempts a JOIN users u ON u.id = a.student_id LEFT JOIN student_profiles sp ON sp.user_id = u.id
            LEFT JOIN results r ON r.attempt_id = a.id
            WHERE a.exam_id = @examId AND (@status::text IS NULL OR a.status = @status)
            ORDER BY a.submitted_at NULLS LAST, a.id
            """,
            new { examId, status = string.IsNullOrWhiteSpace(status) ? null : status }
        );
        var integrity = await IntegrityAsync(conn, examId);
        return Ok(
            rows.Select(r => new
            {
                attemptId = (int)r.id,
                student = new
                {
                    id = (int)r.student_id, fullName = (string)r.full_name,
                    studentNumber = (string?)r.student_number,
                },
                status = (string)r.status,
                startedAt = (DateTime)r.started_at,
                submittedAt = (DateTime?)r.submitted_at,
                autoScore = (decimal)r.auto_score,
                pendingManual = r.status == "IN_PROGRESS" ? 0 : (int)r.pending_manual,
                resultId = (int?)r.result_id,
                resultStatus = (string?)r.result_status,
                score = (decimal?)r.score,
                integrityLevel = integrity.TryGetValue((int)r.id, out var i) ? i.Level : "NORMAL",
            })
        );
    }

    [HttpGet("attempts/{attemptId:int}/marking")]
    public async Task<IActionResult> Marking(int attemptId)
    {
        var (attempt, exam) = await OwnAttemptAsync(attemptId);
        if (attempt is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var student = await conn.QuerySingleAsync(
            """
            SELECT u.id, u.full_name, sp.student_number FROM users u LEFT JOIN student_profiles sp ON sp.user_id = u.id WHERE u.id = @StudentId
            """,
            new { attempt.StudentId }
        );
        var answers = await LoadAnswersToMarkAsync(conn, attempt);
        var options = await AnswerOptions.LoadAsync(conn, answers.Keys.ToArray());
        var result = await conn.QuerySingleOrDefaultAsync<ResultRow>(
            """
            SELECT id, attempt_id, score, total_marks, percentage, objective_correct, objective_incorrect, status,
                   overall_feedback, released_at
            FROM results WHERE attempt_id = @attemptId
            """,
            new { attemptId }
        );
        var list = AssessmentStore
            .QuestionOrder(attempt)
            .Where(answers.ContainsKey)
            .Select((questionId, i) => ToMarkingQuestion(answers[questionId], i + 1, options))
            .ToList();
        return Ok(
            new
            {
                attempt = new
                {
                    attempt.Id, attempt.ExamId, examTitle = exam!.Title, attempt.Status,
                    attempt.StartedAt, attempt.SubmittedAt,
                },
                student = new
                {
                    id = (int)student.id, fullName = (string)student.full_name,
                    studentNumber = (string?)student.student_number,
                },
                result,
                answers = list,
                uploads = Array.Empty<object>(),
                overallFeedback = result?.OverallFeedback,
            }
        );
    }

    /// <summary>Saves the lecturer's marks. Not allowed once RELEASED. A VERIFIED result goes back to DRAFT when marks change.</summary>
    [HttpPut("attempts/{attemptId:int}/marks")]
    public async Task<IActionResult> SaveMarks(int attemptId, MarksInput input)
    {
        var (attempt, _) = await OwnAttemptAsync(attemptId);
        if (attempt is null)
            return NotFound();
        if (attempt.Status == "IN_PROGRESS")
            return this.Error(409, "The student is still writing this exam.", ErrorCodes.InvalidState);
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var status = await conn.ExecuteScalarAsync<string>(
            "SELECT status FROM results WHERE attempt_id = @attemptId",
            new { attemptId }
        );
        if (status == "RELEASED")
            return this.Error(409, "This result is already released.", ErrorCodes.InvalidState);
        if (await CheckMarksAsync(conn, attempt.ExamId, input.Marks) is { } problem)
            return this.Error(400, problem);
        await StoreMarksAsync(conn, attemptId, input, me);
        var r = await conn.QuerySingleAsync(
            "SELECT id, score, total_marks, status FROM results WHERE attempt_id = @attemptId",
            new { attemptId }
        );
        return Ok(
            new
            {
                resultId = (int)r.id, score = (decimal)r.score, totalMarks = (decimal)r.total_marks,
                status = (string)r.status,
            }
        );
    }

    [HttpGet("exams/{examId:int}/results")]
    public async Task<IActionResult> Results(int examId)
    {
        var exam = await OwnExamAsync(examId);
        if (exam is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = (
            await conn.QueryAsync(
                """
                SELECT r.id, r.attempt_id, r.score, r.percentage, r.status, u.id AS student_id, u.full_name, sp.student_number,
                       (SELECT count(*)::int FROM attempt_answers aa WHERE aa.attempt_id = a.id AND aa.marks_awarded IS NULL) AS pending_manual
                FROM results r JOIN exam_attempts a ON a.id = r.attempt_id JOIN users u ON u.id = a.student_id
                LEFT JOIN student_profiles sp ON sp.user_id = u.id
                WHERE a.exam_id = @examId ORDER BY r.percentage DESC
                """,
                new { examId }
            )
        ).ToList();
        var pcts = rows.Select(r => (decimal)r.percentage).ToList();
        return Ok(
            new
            {
                stats = new
                {
                    submitted = rows.Count,
                    average = pcts.Count > 0 ? Math.Round(pcts.Average(), 1) : 0,
                    highest = pcts.Count > 0 ? pcts.Max() : 0,
                    lowest = pcts.Count > 0 ? pcts.Min() : 0,
                    passRate = pcts.Count > 0 && exam.PassPercentage is { } pass
                        ? Math.Round(100m * pcts.Count(p => p >= pass) / pcts.Count, 1)
                        : (decimal?)null,
                },
                results = rows.Select(r => new
                {
                    resultId = (int)r.id,
                    attemptId = (int)r.attempt_id,
                    student = new
                    {
                        id = (int)r.student_id, fullName = (string)r.full_name,
                        studentNumber = (string?)r.student_number,
                    },
                    score = (decimal)r.score,
                    percentage = (decimal)r.percentage,
                    status = (string)r.status,
                    pendingManual = (int)r.pending_manual,
                }),
            }
        );
    }

    /// <summary>DRAFT → VERIFIED for results with nothing left to mark (all of them by default).</summary>
    [HttpPost("exams/{examId:int}/results/verify")]
    public async Task<IActionResult> Verify(int examId, ResultIdsInput input)
    {
        if (await OwnExamAsync(examId) is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var ids = input.ResultIds is { Length: > 0 } ? input.ResultIds : null;
        var candidates = await conn.ExecuteScalarAsync<int>(
            """
            SELECT count(*)::int FROM results r JOIN exam_attempts a ON a.id = r.attempt_id
            WHERE a.exam_id = @examId AND r.status = 'DRAFT' AND (@ids::int[] IS NULL OR r.id = ANY(@ids))
            """,
            new { examId, ids }
        );
        var verified = await conn.ExecuteAsync(
            """
            UPDATE results r SET status = 'VERIFIED', verified_by = @me, verified_at = now(), updated_at = now()
            FROM exam_attempts a
            WHERE a.id = r.attempt_id AND a.exam_id = @examId AND r.status = 'DRAFT' AND (@ids::int[] IS NULL OR r.id = ANY(@ids))
              AND NOT EXISTS (SELECT 1 FROM attempt_answers aa WHERE aa.attempt_id = a.id AND aa.marks_awarded IS NULL)
            """,
            new { examId, ids, me = User.GetUserId() }
        );
        return Ok(new { verified, skipped = candidates - verified });
    }

    /// <summary>VERIFIED → RELEASED. Students are told, and Module 4/5 recalculate (results-released event).</summary>
    [HttpPost("exams/{examId:int}/results/release")]
    public async Task<IActionResult> Release(int examId, ResultIdsInput input)
    {
        var exam = await OwnExamAsync(examId);
        if (exam is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var ids = input.ResultIds is { Length: > 0 } ? input.ResultIds : null;
        var released = (
            await conn.QueryAsync<(int ResultId, int StudentId)>(
                """
                UPDATE results r SET status = 'RELEASED', released_by = @me, released_at = now(), updated_at = now()
                FROM exam_attempts a
                WHERE a.id = r.attempt_id AND a.exam_id = @examId AND r.status = 'VERIFIED' AND (@ids::int[] IS NULL OR r.id = ANY(@ids))
                RETURNING r.id, a.student_id
                """,
                new { examId, ids, me = User.GetUserId() }
            )
        ).ToList();
        foreach (var (resultId, studentId) in released)
            await notifications.NotifyAsync(
                studentId,
                new NotificationRequest(
                    "RESULT",
                    "Result released",
                    $"Your result for {exam.Title} is ready.",
                    $"/student/results/{resultId}",
                    "RESULT",
                    resultId,
                    Email: true
                )
            );
        if (released.Count > 0)
            await events.PublishAsync(
                new ResultsReleased(
                    examId,
                    exam.CourseId,
                    released.Select(r => r.StudentId).Distinct().ToList(),
                    released.Select(r => r.ResultId).ToList()
                )
            );
        return Ok(new { released = released.Count });
    }

    [HttpGet("exams/{examId:int}/integrity")]
    public async Task<IActionResult> Integrity(int examId)
    {
        if (await OwnExamAsync(examId) is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var names = (
            await conn.QueryAsync<(int AttemptId, int StudentId, string FullName, string? Number)>(
                """
                SELECT a.id, u.id, u.full_name, sp.student_number FROM exam_attempts a JOIN users u ON u.id = a.student_id
                LEFT JOIN student_profiles sp ON sp.user_id = u.id WHERE a.exam_id = @examId ORDER BY a.id
                """,
                new { examId }
            )
        ).ToList();
        var stats = await IntegrityAsync(conn, examId);
        return Ok(
            names.Select(n =>
            {
                var s = stats.GetValueOrDefault(n.AttemptId);
                return new
                {
                    n.AttemptId,
                    student = new { id = n.StudentId, fullName = n.FullName, studentNumber = n.Number },
                    focusLosses = s?.FocusLosses ?? 0,
                    answerChanges = s?.AnswerChanges ?? 0,
                    fastAnswers = s?.FastAnswers ?? 0,
                    longPauses = s?.LongPauses ?? 0,
                    level = s?.Level ?? "NORMAL",
                    reasons = s?.Reasons ?? [],
                };
            })
        );
    }

    [HttpGet("attempts/{attemptId:int}/events")]
    public async Task<IActionResult> Timeline(int attemptId)
    {
        var (attempt, _) = await OwnAttemptAsync(attemptId);
        if (attempt is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<(string Type, int? QuestionId, DateTime At)>(
            "SELECT event_type, question_id, server_at FROM attempt_events WHERE attempt_id = @attemptId ORDER BY server_at, id",
            new { attemptId }
        );
        return Ok(rows.Select(r => new { type = r.Type, questionId = r.QuestionId, at = r.At }));
    }

    // ---------- helpers ----------

    private sealed record IntegrityStats(
        int FocusLosses, int AnswerChanges, int FastAnswers, int LongPauses, string Level,
        List<string> Reasons
    );

    private static async Task<Dictionary<int, IntegrityStats>> IntegrityAsync(NpgsqlConnection conn, int examId)
    {
        var attempts = (
            await conn.QueryAsync<(int Id, string Order)>(
                "SELECT id, question_order::text FROM exam_attempts WHERE exam_id = @examId",
                new { examId }
            )
        ).ToDictionary(a => a.Id, a => (JsonSerializer.Deserialize<List<int>>(a.Order) ?? []).Count);
        var evs = (
            await conn.QueryAsync<(int AttemptId, string Type, int? QuestionId, DateTime At)>(
                """
                SELECT ev.attempt_id, ev.event_type, ev.question_id, ev.server_at FROM attempt_events ev
                JOIN exam_attempts a ON a.id = ev.attempt_id WHERE a.exam_id = @examId
                """,
                new { examId }
            )
        ).ToLookup(e => e.AttemptId);
        return attempts.ToDictionary(
            a => a.Key,
            a =>
            {
                var c = AssessmentRules.CountEvents(evs[a.Key].Select(e => (e.Type, e.QuestionId, e.At)));
                var (level, reasons) = AssessmentRules.Integrity(
                    c.FocusLosses, c.AnswerChanges, c.FastAnswers, a.Value, c.Answered
                );
                return new IntegrityStats(c.FocusLosses, c.AnswerChanges, c.FastAnswers, c.LongPauses, level, reasons);
            }
        );
    }

    private async Task<ExamRow?> OwnExamAsync(int examId)
    {
        var exam = await store.ExamAsync(examId);
        return exam is not null && await access.IsCourseLecturerAsync(exam.CourseId, User.GetUserId()) ? exam : null;
    }

    private async Task<(AttemptRow? Attempt, ExamRow? Exam)> OwnAttemptAsync(int attemptId)
    {
        var attempt = await store.AttemptAsync(attemptId);
        if (attempt is null)
            return (null, null);
        var exam = await OwnExamAsync(attempt.ExamId);
        if (exam is null)
            return (null, null);
        return (await store.RefreshAsync(attempt), exam);
    }

    /// <summary>All answers of one attempt with the marking guide (model answer) for the lecturer, by question id.</summary>
    private static async Task<Dictionary<int, AnswerRow>> LoadAnswersToMarkAsync(NpgsqlConnection conn, AttemptRow attempt)
    {
        var rows = await conn.QueryAsync<AnswerRow>(
            """
            SELECT aa.question_id, q.question_type, q.question_text, t.name AS topic_name, eq.marks AS max_marks, aa.selected_option_id, aa.answer_text,
                   aa.flagged, aa.auto_marks, aa.marks_awarded, aa.feedback, q.correct_answer, q.accepted_answers::text AS accepted_answers,
                   q.model_answer, q.explanation
            FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id JOIN course_topics t ON t.id = q.topic_id
            JOIN exam_questions eq ON eq.exam_id = @ExamId AND eq.question_id = q.id
            WHERE aa.attempt_id = @Id
            """,
            new { attempt.ExamId, attempt.Id }
        );
        return rows.ToDictionary(a => a.QuestionId);
    }

    /// <summary>One question on the marking page: the student's answer next to the correct or model answer.</summary>
    private static object ToMarkingQuestion(AnswerRow a, int orderNo, List<OptionRow> options) =>
        new
        {
            questionId = a.QuestionId,
            orderNo,
            type = a.QuestionType,
            text = a.QuestionText,
            topicName = a.TopicName,
            maxMarks = a.MaxMarks,
            modelAnswer = a.ModelAnswer,
            correctAnswer = AnswerText.Correct(a, options),
            studentAnswer = AnswerText.Given(a, options),
            autoMarks = a.AutoMarks,
            marksAwarded = a.MarksAwarded,
            feedback = a.Feedback,
            needsMarking = a.MarksAwarded is null,
        };

    /// <summary>Every mark must belong to a question of this exam and not be above its maximum. Returns the problem or null.</summary>
    private static async Task<string?> CheckMarksAsync(NpgsqlConnection conn, int examId, MarkInput[] marks)
    {
        var rows = await conn.QueryAsync<(int QuestionId, decimal Marks)>(
            "SELECT question_id, marks FROM exam_questions WHERE exam_id = @examId",
            new { examId }
        );
        var max = rows.ToDictionary(x => x.QuestionId, x => x.Marks);
        foreach (var m in marks)
        {
            if (!max.TryGetValue(m.QuestionId, out var limit))
                return "That question is not in this exam.";
            if (m.MarksAwarded > limit)
                return $"Marks for a question cannot be more than {limit}.";
        }
        return null;
    }

    /// <summary>Saves the marks and the feedback, then adds up the score again, all in one transaction.</summary>
    private static async Task StoreMarksAsync(NpgsqlConnection conn, int attemptId, MarksInput input, int me)
    {
        await using var tx = await conn.BeginTransactionAsync();
        foreach (var m in input.Marks)
            await conn.ExecuteAsync(
                """
                UPDATE attempt_answers
                SET marks_awarded = @MarksAwarded, feedback = @feedback, marked_by = @me, marked_at = now()
                WHERE attempt_id = @attemptId AND question_id = @QuestionId
                """,
                new { m.MarksAwarded, feedback = TextInput.Clean(m.Feedback), me, attemptId, m.QuestionId },
                tx
            );
        await conn.ExecuteAsync(
            """
            UPDATE results SET overall_feedback = COALESCE(@feedback, overall_feedback), status = 'DRAFT',
                   verified_by = NULL, verified_at = NULL
            WHERE attempt_id = @attemptId
            """,
            new { feedback = TextInput.Clean(input.OverallFeedback), attemptId },
            tx
        );
        await AssessmentStore.RecomputeAsync(conn, tx, attemptId);
        await tx.CommitAsync();
    }
}
