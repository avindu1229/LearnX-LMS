using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Exams for lecturers: list, open, create, edit and delete.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class ExamsController(
    CourseAccess access, NpgsqlDataSource db, AssessmentStore assessmentStore, ExamAccess examAccess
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

    [HttpGet("exams/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var exam = await assessmentStore.ExamAsync(id);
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

    [HttpDelete("exams/{id:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Delete(int id)
    {
        if (await examAccess.OwnDraftAsync(this, id) is { } problem)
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
}
