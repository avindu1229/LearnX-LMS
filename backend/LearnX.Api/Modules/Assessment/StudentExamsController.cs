using System.Text.Json;
using Dapper;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Assessment;

/// <summary>
/// Module 3: the student's side of exams (API_CONTRACT.md §8.4). The server owns the timer and the marks:
/// correct answers never reach the browser until the result is RELEASED, and the student id always comes from the session.
/// </summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Student)]
public sealed class StudentExamsController(NpgsqlDataSource db, CourseAccess access, AssessmentStore store)
    : ControllerBase
{
    private static readonly string[] ClientEventTypes = ["VIEW", "FOCUS_LOST", "FOCUS_BACK"];

    [HttpGet("me/exams")]
    public async Task<IActionResult> MyExams([FromQuery] string? phase, [FromQuery] int? courseId)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var exams = await conn.QueryAsync<ExamRow>(
            AssessmentStore.ExamSelect
                + """
                 WHERE e.status IN ('SCHEDULED', 'CANCELLED') AND (@courseId::int IS NULL OR e.course_id = @courseId)
                   AND EXISTS (SELECT 1 FROM enrollments en WHERE en.course_id = e.course_id AND en.student_id = @me AND en.status = 'ACTIVE')
                 ORDER BY e.starts_at
                """,
            new { me, courseId }
        );
        var list = new List<StudentExamDto>();
        foreach (var e in exams)
        {
            if (phase is not null && e.Phase != phase)
                continue;
            list.Add(await ToStudentAsync(conn, e, me));
        }
        return Ok(list);
    }

    [HttpGet("me/exams/{examId:int}")]
    public async Task<IActionResult> MyExam(int examId)
    {
        var me = User.GetUserId();
        var exam = await store.ExamAsync(examId);
        if (
            exam is null
            || exam.Status is not ("SCHEDULED" or "CANCELLED")
            || !await access.IsEnrolledAsync(exam.CourseId, me)
        )
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        return Ok(await ToStudentAsync(conn, exam, me));
    }

    /// <summary>Starts a new attempt, or returns the one already running (200). The question and option order is fixed per attempt.</summary>
    [HttpPost("exams/{examId:int}/attempts")]
    public async Task<IActionResult> Start(int examId)
    {
        var me = User.GetUserId();
        var exam = await store.ExamAsync(examId);
        if (
            exam is null
            || exam.Status is not ("SCHEDULED" or "CANCELLED")
            || !await access.IsEnrolledAsync(exam.CourseId, me)
        )
            return NotFound();

        if (await store.OpenAttemptAsync(examId, me) is { } running)
        {
            running = await store.RefreshAsync(running);
            if (running!.Status == "IN_PROGRESS")
                return Ok(await AttemptDtoAsync(running, exam.Title));
        }
        if (exam.Phase != "OPEN")
            return this.Error(409, "This exam is not open now.", ErrorCodes.InvalidState);

        var used = await CountAttemptsAsync(examId, me);
        if (used >= exam.AllowedAttempts)
            return this.Error(409, "You have used all your attempts for this exam.", ErrorCodes.InvalidState);

        if (await CreateAttemptAsync(exam, me, used + 1) is { } attemptId)
            return StatusCode(201, await AttemptDtoAsync((await store.AttemptAsync(attemptId))!, exam.Title));

        // Two clicks at the same moment: give back the attempt the other request created.
        var other = await store.OpenAttemptAsync(examId, me);
        return other is null
            ? this.Error(409, "Please try again.", ErrorCodes.InvalidState)
            : Ok(await AttemptDtoAsync(other, exam.Title));
    }

    [HttpGet("attempts/{attemptId:int}")]
    public async Task<IActionResult> GetAttempt(int attemptId)
    {
        var attempt = await OwnAttemptAsync(attemptId);
        if (attempt is null)
            return NotFound();
        attempt = await store.RefreshAsync(attempt);
        var exam = await store.ExamAsync(attempt!.ExamId);
        return Ok(await AttemptDtoAsync(attempt, exam!.Title));
    }

    [HttpPut("attempts/{attemptId:int}/answers/{questionId:int}")]
    public async Task<IActionResult> SaveAnswer(int attemptId, int questionId, AnswerInput input)
    {
        var attempt = await OwnAttemptAsync(attemptId);
        if (attempt is null)
            return NotFound();
        if (
            attempt.Status != "IN_PROGRESS"
            || DateTime.UtcNow > attempt.ExpiresAt.AddSeconds(AssessmentStore.GraceSeconds)
        )
        {
            await store.RefreshAsync(attempt);
            return this.Error(
                409, "This attempt is closed. Your saved answers were submitted.",
                ErrorCodes.AttemptClosed
            );
        }
        if (!AssessmentStore.QuestionOrder(attempt).Contains(questionId))
            return NotFound();

        await using var conn = await db.OpenConnectionAsync();
        var current = await LoadSavedAnswerAsync(conn, attemptId, questionId);
        var allowedOptions = AssessmentStore.OptionOrder(attempt).GetValueOrDefault(questionId, []);
        var (optionId, text, error) = ReadAnswer(input, current, allowedOptions);
        if (error is not null)
            return this.Error(400, error);

        var answering = input.OptionId is not null || input.Text is not null;
        var updated = new SavedAnswer(current.Type, optionId, text, input.Flagged ?? current.Flagged);
        var savedAt = await StoreAnswerAsync(conn, attemptId, questionId, current, updated, answering);
        return Ok(new { savedAt });
    }

    /// <summary>The browser may only report VIEW, FOCUS_LOST and FOCUS_BACK; anything else is ignored.</summary>
    [HttpPost("attempts/{attemptId:int}/events")]
    public async Task<IActionResult> Events(int attemptId, EventsInput input)
    {
        var attempt = await OwnAttemptAsync(attemptId);
        if (attempt is null)
            return NotFound();
        if (attempt.Status != "IN_PROGRESS")
            return NoContent();
        var valid = AssessmentStore.QuestionOrder(attempt);
        var rows = input
            .Events.Where(e =>
                ClientEventTypes.Contains(e.Type) && (e.QuestionId is null || valid.Contains(e.QuestionId.Value))
            )
            .Select(e => new { attemptId, type = e.Type, e.QuestionId, at = e.At?.ToUniversalTime() })
            .ToList();
        if (rows.Count > 0)
        {
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(
                "INSERT INTO attempt_events (attempt_id, event_type, question_id, client_at) VALUES (@attemptId, @type, @QuestionId, @at)",
                rows
            );
        }
        return NoContent();
    }

    [HttpPost("attempts/{attemptId:int}/submit")]
    public async Task<IActionResult> Submit(int attemptId)
    {
        var attempt = await OwnAttemptAsync(attemptId);
        if (attempt is null)
            return NotFound();
        if (attempt.Status == "IN_PROGRESS")
        {
            var late = DateTime.UtcNow > attempt.ExpiresAt.AddSeconds(AssessmentStore.GraceSeconds);
            await store.FinalizeAsync(attemptId, automatic: late);
            attempt = await store.AttemptAsync(attemptId);
        }
        return Ok(new { status = attempt!.Status, submittedAt = attempt.SubmittedAt });
    }

    [HttpGet("me/results")]
    public async Task<IActionResult> MyResults([FromQuery] int? courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync(
            """
            SELECT r.id, e.id AS exam_id, e.title AS exam_title, c.title AS course_title, e.course_id, r.score, r.total_marks, r.percentage,
                   e.pass_percentage, r.released_at
            FROM results r JOIN exam_attempts a ON a.id = r.attempt_id JOIN exams e ON e.id = a.exam_id JOIN courses c ON c.id = e.course_id
            WHERE a.student_id = @me AND r.status = 'RELEASED' AND (@courseId::int IS NULL OR e.course_id = @courseId)
            ORDER BY r.released_at DESC
            """,
            new { me = User.GetUserId(), courseId }
        );
        return Ok(
            rows.Select(r => new
            {
                id = (int)r.id,
                examId = (int)r.exam_id,
                examTitle = (string)r.exam_title,
                courseTitle = (string)r.course_title,
                courseId = (int)r.course_id,
                score = (decimal)r.score,
                totalMarks = (decimal)r.total_marks,
                percentage = (decimal)r.percentage,
                passed = r.pass_percentage is null ? (bool?)null : (decimal)r.percentage >= (decimal)r.pass_percentage,
                releasedAt = (DateTime)r.released_at,
            })
        );
    }

    /// <summary>A released result with the correct answers and explanations. Unreleased results are 404 (not "yours yet").</summary>
    [HttpGet("me/results/{resultId:int}")]
    public async Task<IActionResult> MyResult(int resultId)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var head = await conn.QuerySingleOrDefaultAsync(
            """
            SELECT r.id, r.attempt_id, e.id AS exam_id, e.title AS exam_title, c.title AS course_title, r.score, r.total_marks, r.percentage,
                   e.pass_percentage, r.objective_correct, r.objective_incorrect, r.released_at, r.overall_feedback, a.question_order::text AS question_order
            FROM results r JOIN exam_attempts a ON a.id = r.attempt_id JOIN exams e ON e.id = a.exam_id JOIN courses c ON c.id = e.course_id
            WHERE r.id = @resultId AND a.student_id = @me AND r.status = 'RELEASED'
            """,
            new { resultId, me }
        );
        if (head is null)
            return NotFound();
        int attemptId = head.attempt_id;
        var order = JsonSerializer.Deserialize<List<int>>((string)head.question_order) ?? [];
        var answers = await LoadResultAnswersAsync(conn, attemptId);
        var options = await AnswerOptions.LoadAsync(conn, answers.Keys.ToArray());
        var questions = order
            .Where(answers.ContainsKey)
            .Select((questionId, i) => ToResultQuestion(answers[questionId], i + 1, options))
            .ToList();

        return Ok(
            new
            {
                id = (int)head.id,
                examId = (int)head.exam_id,
                examTitle = (string)head.exam_title,
                courseTitle = (string)head.course_title,
                score = (decimal)head.score,
                totalMarks = (decimal)head.total_marks,
                percentage = (decimal)head.percentage,
                passed = head.pass_percentage is null
                    ? (bool?)null
                    : (decimal)head.percentage >= (decimal)head.pass_percentage,
                objectiveCorrect = (int)head.objective_correct,
                objectiveIncorrect = (int)head.objective_incorrect,
                status = "RELEASED",
                releasedAt = (DateTime)head.released_at,
                feedback = (string?)head.overall_feedback,
                questions,
            }
        );
    }

    // ---------- helpers ----------

    /// <summary>The attempt only if it belongs to the signed-in student (otherwise null → 404).</summary>
    private async Task<AttemptRow?> OwnAttemptAsync(int attemptId)
    {
        var a = await store.AttemptAsync(attemptId);
        return a is not null && a.StudentId == User.GetUserId() ? a : null;
    }

    private async Task<StudentExamDto> ToStudentAsync(NpgsqlConnection conn, ExamRow e, int me)
    {
        var s = await conn.QuerySingleAsync<(int Used, int? Active, int? ResultId)>(
            """
            SELECT (SELECT count(*)::int FROM exam_attempts WHERE exam_id = @Id AND student_id = @me),
                   (SELECT id FROM exam_attempts WHERE exam_id = @Id AND student_id = @me AND status = 'IN_PROGRESS'),
                   (SELECT r.id FROM results r JOIN exam_attempts a ON a.id = r.attempt_id
                    WHERE a.exam_id = @Id AND a.student_id = @me AND r.status = 'RELEASED' ORDER BY r.percentage DESC LIMIT 1)
            """,
            new { e.Id, me }
        );
        var canStart = e.Phase == "OPEN" && (s.Active is not null || s.Used < e.AllowedAttempts);
        return new StudentExamDto(
            e.Id,
            e.CourseId,
            e.CourseTitle,
            e.Title,
            e.ExamType,
            e.Instructions,
            e.DurationMinutes,
            e.AllowedAttempts,
            e.StartsAt,
            e.EndsAt,
            e.Status,
            e.Status == "CANCELLED" ? e.CancelReason : null,
            e.Phase,
            e.QuestionCount,
            e.TotalMarks,
            s.Used,
            s.Active,
            canStart,
            s.ResultId
        );
    }

    private async Task<AttemptDto> AttemptDtoAsync(AttemptRow attempt, string examTitle)
    {
        await using var conn = await db.OpenConnectionAsync();
        var answers = (
            await conn.QueryAsync<AnswerRow>(
                """
                SELECT aa.question_id, q.question_type, q.question_text, eq.marks AS max_marks, aa.selected_option_id, aa.answer_text, aa.flagged
                FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id
                JOIN exam_questions eq ON eq.exam_id = @ExamId AND eq.question_id = q.id
                WHERE aa.attempt_id = @Id
                """,
                new { attempt.ExamId, attempt.Id }
            )
        ).ToDictionary(a => a.QuestionId);
        var optionText = (
            await conn.QueryAsync<(int Id, string Text)>(
                "SELECT id, option_text FROM question_options WHERE question_id = ANY(@ids)",
                new { ids = answers.Keys.ToArray() }
            )
        ).ToDictionary(o => o.Id, o => o.Text);
        var optionOrder = AssessmentStore.OptionOrder(attempt);

        var questions = AssessmentStore
            .QuestionOrder(attempt)
            .Where(answers.ContainsKey)
            .Select((questionId, i) => ToAttemptQuestion(answers[questionId], i + 1, optionOrder, optionText))
            .ToList();
        return new AttemptDto(
            attempt.Id,
            attempt.ExamId,
            examTitle,
            attempt.Status,
            attempt.StartedAt,
            attempt.ExpiresAt,
            DateTime.UtcNow,
            attempt.SubmittedAt,
            questions,
            []
        );
    }

    /// <summary>How many times this student already started the exam.</summary>
    private async Task<int> CountAttemptsAsync(int examId, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int>(
            "SELECT count(*)::int FROM exam_attempts WHERE exam_id = @examId AND student_id = @me",
            new { examId, me }
        );
    }

    /// <summary>
    /// Creates the attempt with its own question order, option order and end time.
    /// Returns null when another request created one at the same moment.
    /// </summary>
    private async Task<int?> CreateAttemptAsync(ExamRow exam, int me, int attemptNo)
    {
        await using var conn = await db.OpenConnectionAsync();
        var questions = (
            await conn.QueryAsync<int>(
                "SELECT question_id FROM exam_questions WHERE exam_id = @Id ORDER BY order_no",
                new { exam.Id }
            )
        ).AsList();
        var questionOrder = exam.ShuffleQuestions ? AssessmentRules.Shuffle(questions, Random.Shared) : questions;
        var optionOrder = await OptionOrderAsync(conn, questions, exam.ShuffleOptions);

        // The time ends after the duration, or when the exam closes, whichever comes first.
        var expires = new[] { DateTime.UtcNow.AddMinutes(exam.DurationMinutes), exam.EndsAt!.Value }.Min();
        try
        {
            await using var tx = await conn.BeginTransactionAsync();
            var attemptId = await conn.ExecuteScalarAsync<int>(
                """
                INSERT INTO exam_attempts (exam_id, student_id, attempt_no, expires_at, question_order, option_order)
                VALUES (@Id, @me, @attemptNo, @expires, @questionJson::jsonb, @optionJson::jsonb) RETURNING id
                """,
                new
                {
                    exam.Id, me, attemptNo, expires,
                    questionJson = JsonSerializer.Serialize(questionOrder),
                    optionJson = JsonSerializer.Serialize(optionOrder),
                },
                tx
            );
            await conn.ExecuteAsync(
                "INSERT INTO attempt_answers (attempt_id, question_id) SELECT @attemptId, unnest(@ids)",
                new { attemptId, ids = questions.ToArray() },
                tx
            );
            await conn.ExecuteAsync(
                "INSERT INTO attempt_events (attempt_id, event_type) VALUES (@attemptId, 'START')",
                new { attemptId },
                tx
            );
            await tx.CommitAsync();
            return attemptId;
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return null;
        }
    }

    /// <summary>For each question: its option ids in the order this student will see them.</summary>
    private static async Task<Dictionary<string, List<int>>> OptionOrderAsync(
        NpgsqlConnection conn, List<int> questionIds, bool shuffle
    )
    {
        var options = await conn.QueryAsync<(int QuestionId, int Id)>(
            "SELECT question_id, id FROM question_options WHERE question_id = ANY(@ids) ORDER BY question_id, order_no",
            new { ids = questionIds.ToArray() }
        );
        return options
            .GroupBy(o => o.QuestionId)
            .ToDictionary(
                g => g.Key.ToString(),
                g => shuffle
                    ? AssessmentRules.Shuffle(g.Select(o => o.Id).ToList(), Random.Shared)
                    : g.Select(o => o.Id).ToList()
            );
    }

    /// <summary>
    /// Checks the answer for its question type. Returns the option and text to save, or an error message.
    /// When only the flag changes, the old answer is kept.
    /// </summary>
    private static (int? OptionId, string? Text, string? Error) ReadAnswer(
        AnswerInput input, SavedAnswer current, List<int> allowedOptions
    )
    {
        if (input.OptionId is null && input.Text is null)
            return (current.OptionId, current.Text, null);
        switch (current.Type)
        {
            case "MCQ":
                return input.OptionId is { } option && allowedOptions.Contains(option)
                    ? (option, null, null)
                    : (null, null, "Choose one of the options.");
            case "TRUE_FALSE":
                var answer = input.Text?.Trim().ToUpperInvariant();
                return answer is "TRUE" or "FALSE"
                    ? (current.OptionId, answer, null)
                    : (null, null, "Choose True or False.");
            default:
                return (current.OptionId, string.IsNullOrWhiteSpace(input.Text) ? null : input.Text, null);
        }
    }

    /// <summary>The answer that is saved now for one question.</summary>
    private static Task<SavedAnswer> LoadSavedAnswerAsync(NpgsqlConnection conn, int attemptId, int questionId) =>
        conn.QuerySingleAsync<SavedAnswer>(
            """
            SELECT q.question_type AS type, aa.selected_option_id AS option_id, aa.answer_text AS text, aa.flagged
            FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id
            WHERE aa.attempt_id = @attemptId AND aa.question_id = @questionId
            """,
            new { attemptId, questionId }
        );

    /// <summary>Writes the answer, and what the student did (saved, changed, flagged) for the integrity report.</summary>
    private static async Task<DateTime> StoreAnswerAsync(
        NpgsqlConnection conn, int attemptId, int questionId, SavedAnswer before, SavedAnswer after, bool answering
    )
    {
        await using var tx = await conn.BeginTransactionAsync();
        var savedAt = await conn.ExecuteScalarAsync<DateTime>(
            """
            UPDATE attempt_answers SET selected_option_id = @OptionId, answer_text = @Text, flagged = @Flagged,
                   saved_at = CASE WHEN @answering THEN now() ELSE saved_at END
            WHERE attempt_id = @attemptId AND question_id = @questionId
            RETURNING COALESCE(saved_at, now())
            """,
            new { after.OptionId, after.Text, after.Flagged, answering, attemptId, questionId },
            tx
        );
        foreach (var type in EventsFor(before, after, answering))
            await conn.ExecuteAsync(
                "INSERT INTO attempt_events (attempt_id, event_type, question_id) VALUES (@attemptId, @type, @questionId)",
                new { attemptId, type, questionId },
                tx
            );
        await tx.CommitAsync();
        return savedAt;
    }

    /// <summary>Compares the answer before and after to name what happened: SAVE, CHANGE, FLAG or UNFLAG.</summary>
    private static List<string> EventsFor(SavedAnswer before, SavedAnswer after, bool answering)
    {
        var events = new List<string>();
        if (answering && (after.OptionId != before.OptionId || after.Text != before.Text))
            events.Add(before.OptionId is null && before.Text is null ? "SAVE" : "CHANGE");
        if (after.Flagged != before.Flagged)
            events.Add(after.Flagged ? "FLAG" : "UNFLAG");
        return events;
    }

    /// <summary>One answer as it is stored in attempt_answers.</summary>
    private sealed record SavedAnswer(string Type, int? OptionId, string? Text, bool Flagged);

    /// <summary>Every answer of the attempt with its question, correct answer and marks, by question id.</summary>
    private static async Task<Dictionary<int, AnswerRow>> LoadResultAnswersAsync(NpgsqlConnection conn, int attemptId)
    {
        var rows = await conn.QueryAsync<AnswerRow>(
            """
            SELECT aa.question_id, q.question_type, q.question_text, t.name AS topic_name, eq.marks AS max_marks, aa.selected_option_id, aa.answer_text,
                   aa.flagged, aa.auto_marks, aa.marks_awarded, aa.feedback, q.correct_answer, q.accepted_answers::text AS accepted_answers, q.explanation
            FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id JOIN course_topics t ON t.id = q.topic_id
            JOIN exam_attempts a ON a.id = aa.attempt_id JOIN exam_questions eq ON eq.exam_id = a.exam_id AND eq.question_id = q.id
            WHERE aa.attempt_id = @attemptId
            """,
            new { attemptId }
        );
        return rows.ToDictionary(a => a.QuestionId);
    }

    /// <summary>One question on the result page: your answer, the correct answer and the marks.</summary>
    private static object ToResultQuestion(AnswerRow a, int orderNo, List<OptionRow> options) =>
        new
        {
            questionId = a.QuestionId,
            orderNo,
            text = a.QuestionText,
            type = a.QuestionType,
            topicName = a.TopicName,
            yourAnswer = AnswerText.Given(a, options),
            correctAnswer = AnswerText.Correct(a, options),
            explanation = a.Explanation,
            marksAwarded = a.MarksAwarded ?? 0,
            maxMarks = a.MaxMarks,
            isCorrect = AssessmentRules.IsObjective(a.QuestionType)
                ? (a.MarksAwarded ?? 0) >= a.MaxMarks
                : (bool?)null,
            feedback = a.Feedback,
        };

    /// <summary>One question on the exam page. Options have only an id and text: never which one is correct.</summary>
    private static AttemptQuestionDto ToAttemptQuestion(
        AnswerRow a, int orderNo, Dictionary<int, List<int>> optionOrder, Dictionary<int, string> optionText
    )
    {
        var options =
            a.QuestionType == "MCQ"
                ? optionOrder
                    .GetValueOrDefault(a.QuestionId, [])
                    .Select(id => new AttemptOptionDto(id, optionText[id]))
                    .ToList()
                : null;
        var answered = a.SelectedOptionId is not null || a.AnswerText is not null;
        var answer = answered ? new AttemptAnswerDto(a.SelectedOptionId, a.AnswerText) : null;
        return new AttemptQuestionDto(
            a.QuestionId, orderNo, a.QuestionType, a.QuestionText, a.MaxMarks, options, answer, a.Flagged
        );
    }
}

public sealed record StudentExamDto(
    int Id, int CourseId, string CourseTitle, string Title, string ExamType, string? Instructions,
    int DurationMinutes, int AllowedAttempts, DateTime? StartsAt, DateTime? EndsAt, string Status,
    string? CancelReason, string? Phase, int QuestionCount, decimal TotalMarks, int AttemptsUsed,
    int? ActiveAttemptId, bool CanStart, int? ResultId
);

public sealed record AttemptOptionDto(int Id, string Text);

public sealed record AttemptAnswerDto(int? OptionId, string? Text);

public sealed record AttemptQuestionDto(
    int QuestionId, int OrderNo, string Type, string Text, decimal Marks,
    IReadOnlyList<AttemptOptionDto>? Options, AttemptAnswerDto? Answer, bool Flagged
);

public sealed record AttemptDto(
    int Id, int ExamId, string ExamTitle, string Status, DateTime StartedAt, DateTime ExpiresAt,
    DateTime ServerNow, DateTime? SubmittedAt, IReadOnlyList<AttemptQuestionDto> Questions,
    IReadOnlyList<object> Uploads
);
