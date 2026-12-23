using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Lists of exams for lecturers: one course, or all my courses.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class ExamListController(CourseAccess access, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>The exams of a course.</summary>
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
}
