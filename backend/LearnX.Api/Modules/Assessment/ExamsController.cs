using Dapper;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Assessment;

/// <summary>
/// Module 3: exam builder and scheduling (API_CONTRACT.md §8.3). Only the course's lecturer changes exams; admins may read.
/// An exam can only be edited while it is a DRAFT. Scheduling tells every enrolled student.
/// </summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class ExamsController(
    NpgsqlDataSource db, CourseAccess access, AssessmentStore store, INotificationService notifications
) : ControllerBase
{
    [HttpGet("courses/{courseId:int}/exams")]
    public async Task<IActionResult> List(int courseId, [FromQuery] string? status)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<ExamRow>(
            AssessmentStore.ExamSelect
                + """
                 WHERE e.course_id = @courseId AND (@status::text IS NULL OR e.status = @status)
                 ORDER BY COALESCE(e.starts_at, e.created_at) DESC, e.id DESC
                """,
            new { courseId, status = string.IsNullOrWhiteSpace(status) ? null : status }
        );
        return Ok(rows);
    }

    /// <summary>Every exam of the lecturer's courses (one list for the "My exams" page). Admins see all.</summary>
    [HttpGet("lecturer/exams")]
    public async Task<IActionResult> Mine([FromQuery] string? status)
    {
        var admin = User.GetRole() == Roles.Admin;
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<ExamRow>(
            AssessmentStore.ExamSelect
                + """
                 WHERE (@admin OR c.lecturer_id = @me) AND (@status::text IS NULL OR e.status = @status)
                 ORDER BY COALESCE(e.starts_at, e.created_at) DESC, e.id DESC LIMIT 200
                """,
            new
            {
                admin,
                me = User.GetUserId(),
                status = string.IsNullOrWhiteSpace(status) ? null : status,
            }
        );
        return Ok(rows);
    }

    [HttpPost("courses/{courseId:int}/exams")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Create(int courseId, ExamInput input)
    {
        var me = User.GetUserId();
        if (!await access.IsCourseLecturerAsync(courseId, me))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO exams (course_id, title, description, instructions, exam_type, duration_minutes, allowed_attempts,
                               shuffle_questions, shuffle_options, pass_percentage, created_by)
            VALUES (@courseId, @Title, @Description, @Instructions, @ExamType, @DurationMinutes, @AllowedAttempts,
                    @ShuffleQuestions, @ShuffleOptions, @PassPercentage, @me)
            RETURNING id
            """,
            Params(input, new { courseId, me })
        );
        return StatusCode(201, await store.ExamAsync(id));
    }

    [HttpGet("exams/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var exam = await store.ExamAsync(id);
        if (exam is null || !await access.CanManageCourseAsync(exam.CourseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var questions = await conn.QueryAsync(
            """
            SELECT eq.question_id, eq.order_no, eq.marks, q.question_type, q.difficulty, t.name AS topic_name, q.question_text
            FROM exam_questions eq JOIN questions q ON q.id = eq.question_id JOIN course_topics t ON t.id = q.topic_id
            WHERE eq.exam_id = @id ORDER BY eq.order_no
            """,
            new { id }
        );
        return Ok(
            new
            {
                exam,
                questions = questions.Select(q => new
                {
                    questionId = (int)q.question_id, orderNo = (int)q.order_no,
                    marks = (decimal)q.marks, type = (string)q.question_type,
                    difficulty = (string)q.difficulty, topicName = (string)q.topic_name,
                    text = (string)q.question_text,
                }),
            }
        );
    }

    [HttpPut("exams/{id:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Update(int id, ExamInput input)
    {
        if (await OwnDraftAsync(id) is { } problem)
            return problem;
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE exams SET title = @Title, description = @Description, instructions = @Instructions, exam_type = @ExamType,
                   duration_minutes = @DurationMinutes, allowed_attempts = @AllowedAttempts, shuffle_questions = @ShuffleQuestions,
                   shuffle_options = @ShuffleOptions, pass_percentage = @PassPercentage, updated_at = now()
            WHERE id = @id
            """,
            Params(input, new { id })
        );
        return Ok(await store.ExamAsync(id));
    }

    /// <summary>Replaces the exam's question list (in the given order). Only APPROVED questions of the same course.</summary>
    [HttpPut("exams/{id:int}/questions")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> SetQuestions(int id, ExamQuestionsInput input)
    {
        if (await OwnDraftAsync(id) is { } problem)
            return problem;
        var exam = (await store.ExamAsync(id))!;
        var ids = input.Questions.Select(q => q.QuestionId).ToArray();
        if (ids.Distinct().Count() != ids.Length)
            return this.Error(400, "A question can only be in the exam once.");
        await using var conn = await db.OpenConnectionAsync();
        var marks = (
            await conn.QueryAsync<(int Id, decimal Marks)>(
                "SELECT id, marks FROM questions WHERE id = ANY(@ids) AND course_id = @CourseId AND status = 'APPROVED'",
                new { ids, exam.CourseId }
            )
        ).ToDictionary(r => r.Id, r => r.Marks);
        if (marks.Count != ids.Length)
            return this.Error(400, "Only approved questions of this course can be added.");

        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync("DELETE FROM exam_questions WHERE exam_id = @id", new { id }, tx);
        var n = 0;
        foreach (var q in input.Questions)
            await conn.ExecuteAsync(
                "INSERT INTO exam_questions (exam_id, question_id, order_no, marks) VALUES (@id, @QuestionId, @n, @m)",
                new
                {
                    id,
                    q.QuestionId,
                    n = ++n,
                    m = q.Marks ?? marks[q.QuestionId],
                },
                tx
            );
        await conn.ExecuteAsync("UPDATE exams SET updated_at = now() WHERE id = @id", new { id }, tx);
        await tx.CommitAsync();
        return Ok(await store.ExamAsync(id));
    }

    /// <summary>Random APPROVED questions split by difficulty (EASY/MEDIUM/HARD percentages). Nothing is saved.</summary>
    [HttpPost("exams/{id:int}/questions/suggest")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Suggest(int id, SuggestInput input)
    {
        var exam = await store.ExamAsync(id);
        if (exam is null || !await access.IsCourseLecturerAsync(exam.CourseId, User.GetUserId()))
            return NotFound();
        var dist = input.Distribution ?? [];
        if (AssessmentRules.Levels.Sum(l => dist.GetValueOrDefault(l)) != 100 || dist.Values.Any(v => v < 0))
            return this.Error(400, "The EASY, MEDIUM and HARD percentages must add up to 100.");

        var wanted = AssessmentRules.CountPerLevel(input.Count, dist);
        await using var conn = await db.OpenConnectionAsync();
        var picked = new List<int>();
        var shortBy = new Dictionary<string, int>();
        foreach (var (level, count) in wanted)
        {
            var ids = await PickRandomAsync(conn, exam.CourseId, level, count, input);
            picked.AddRange(ids);
            shortBy[level] = count - ids.Count;
        }
        var questions = await LoadPickedAsync(conn, picked);
        return Ok(
            new
            {
                questions = picked
                    .Select(p => questions[p])
                    .Select(q => new
                    {
                        q.Id, q.TopicId, q.TopicName, type = q.QuestionType, q.Difficulty, q.Marks,
                        q.Language, text = q.QuestionText,
                    }),
                shortBy,
            }
        );
    }

    [HttpPost("exams/{id:int}/schedule")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Schedule(int id, ScheduleInput input)
    {
        if (await OwnDraftAsync(id) is { } problem)
            return problem;
        var exam = (await store.ExamAsync(id))!;
        var starts = input.StartsAt.ToUniversalTime();
        var ends = input.EndsAt.ToUniversalTime();
        if (exam.QuestionCount == 0)
            return this.Error(400, "Add at least one question before scheduling.");
        if (starts <= DateTime.UtcNow)
            return this.Error(400, "The start time must be in the future.");
        if (ends <= starts)
            return this.Error(400, "The end time must be after the start time.");
        if ((ends - starts).TotalMinutes < exam.DurationMinutes)
            return this.Error(400, $"The window must be at least {exam.DurationMinutes} minutes (the exam duration).");

        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE exams SET status = 'SCHEDULED', starts_at = @starts, ends_at = @ends, updated_at = now() WHERE id = @id",
            new { id, starts, ends }
        );
        await notifications.NotifyCourseStudentsAsync(
            exam.CourseId,
            new NotificationRequest(
                "EXAM",
                "Exam scheduled",
                $"{exam.Title} ({exam.CourseTitle}) opens on {starts:yyyy-MM-dd HH:mm} UTC.",
                "/student/exams",
                "EXAM",
                id,
                Email: true
            )
        );
        return Ok(await store.ExamAsync(id));
    }

    /// <summary>Back to DRAFT, only before the exam starts.</summary>
    [HttpPost("exams/{id:int}/unschedule")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Unschedule(int id)
    {
        var exam = await store.ExamAsync(id);
        if (exam is null || !await access.IsCourseLecturerAsync(exam.CourseId, User.GetUserId()))
            return NotFound();
        if (exam.Phase != "UPCOMING")
            return this.Error(
                409,
                "Only a scheduled exam that has not started can go back to draft.",
                ErrorCodes.InvalidState
            );
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE exams SET status = 'DRAFT', starts_at = NULL, ends_at = NULL, updated_at = now() WHERE id = @id",
            new { id }
        );
        return Ok(await store.ExamAsync(id));
    }

    [HttpPost("exams/{id:int}/cancel")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Cancel(int id, CancelInput input)
    {
        var exam = await store.ExamAsync(id);
        if (exam is null || !await access.IsCourseLecturerAsync(exam.CourseId, User.GetUserId()))
            return NotFound();
        if (exam.Status != "SCHEDULED")
            return this.Error(409, "Only a scheduled exam can be cancelled.", ErrorCodes.InvalidState);
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE exams SET status = 'CANCELLED', cancel_reason = @reason, updated_at = now() WHERE id = @id",
            new { id, reason = input.Reason.Trim() }
        );
        await notifications.NotifyCourseStudentsAsync(
            exam.CourseId,
            new NotificationRequest(
                "EXAM",
                "Exam cancelled",
                $"{exam.Title} ({exam.CourseTitle}) was cancelled: {input.Reason.Trim()}",
                "/student/exams",
                "EXAM",
                id,
                Email: true
            )
        );
        return Ok(await store.ExamAsync(id));
    }

    [HttpDelete("exams/{id:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Delete(int id)
    {
        if (await OwnDraftAsync(id) is { } problem)
            return problem;
        await using var conn = await db.OpenConnectionAsync();
        if (
            await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS (SELECT 1 FROM exam_attempts WHERE exam_id = @id)",
                new { id }
            )
        )
            return this.Error(409, "Students already sat this exam.", ErrorCodes.InUse);
        await conn.ExecuteAsync("DELETE FROM exams WHERE id = @id", new { id });
        return NoContent();
    }

    /// <summary>404 if the exam is not this lecturer's; 409 if it is no longer a DRAFT.</summary>
    private async Task<IActionResult?> OwnDraftAsync(int id)
    {
        var exam = await store.ExamAsync(id);
        if (exam is null || !await access.IsCourseLecturerAsync(exam.CourseId, User.GetUserId()))
            return NotFound();
        return exam.Status == "DRAFT"
            ? null
            : this.Error(409, "Only a draft exam can be changed. Unschedule it first.", ErrorCodes.InvalidState);
    }

    private static DynamicParameters Params(ExamInput i, object extra)
    {
        var p = new DynamicParameters(extra);
        p.AddDynamicParams(
            new
            {
                Title = i.Title.Trim(),
                Description = TextInput.Clean(i.Description),
                Instructions = TextInput.Clean(i.Instructions),
                i.ExamType,
                i.DurationMinutes,
                i.AllowedAttempts,
                i.ShuffleQuestions,
                i.ShuffleOptions,
                i.PassPercentage,
            }
        );
        return p;
    }


    /// <summary>Random approved questions of one difficulty level, inside the chosen topics and types.</summary>
    private static async Task<List<int>> PickRandomAsync(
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
                courseId, level, count,
                topics = input.TopicIds is { Length: > 0 } ? input.TopicIds : null,
                types = input.Types is { Length: > 0 } ? input.Types : null,
            }
        );
        return ids.AsList();
    }

    /// <summary>The full rows of the picked questions, by id.</summary>
    private static async Task<Dictionary<int, QuestionRow>> LoadPickedAsync(NpgsqlConnection conn, List<int> picked)
    {
        var rows = await conn.QueryAsync<QuestionRow>(
            """
            SELECT q.id, q.course_id, q.topic_id, t.name AS topic_name, q.question_type, q.difficulty, q.marks, q.language, q.question_text,
                   q.status, q.source, q.version, q.created_by AS created_by_id, '' AS created_by_name, q.created_at, q.updated_at
            FROM questions q JOIN course_topics t ON t.id = q.topic_id WHERE q.id = ANY(@picked)
            """,
            new { picked = picked.ToArray() }
        );
        return rows.ToDictionary(q => q.Id);
    }
}
