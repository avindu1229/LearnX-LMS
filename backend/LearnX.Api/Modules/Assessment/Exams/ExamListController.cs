using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Lists of exams for lecturers: one course, or all my courses.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class ExamListController(CourseAccess access, NpgsqlDataSource db, AssessmentStore assessmentStore)
    : ControllerBase
{
    /// <summary>Lecturer overview rows, summary totals and server-side filtering/paging.</summary>
    [HttpGet("lecturer/exams/overview")]
    public async Task<IActionResult> Overview(
        [FromQuery] string? search,
        [FromQuery] int? courseId,
        [FromQuery] string? category,
        [FromQuery] string? status,
        [FromQuery] PageQuery paging
    )
    {
        var me = User.GetUserId();
        var role = User.GetRole();
        if (courseId is int selectedCourse && !await access.CanManageCourseAsync(selectedCourse, me, role))
            return NotFound();

        var categoryValue = string.IsNullOrWhiteSpace(category) ? "ALL" : category.Trim().ToUpperInvariant();
        if (categoryValue is not ("ALL" or "SCHEDULED" or "IN_PROGRESS" or "COMPLETED" or "DRAFTS"))
            return this.Error(400, "Choose a valid exam category.");

        var statusValue = string.IsNullOrWhiteSpace(status) ? null : status.Trim().ToUpperInvariant();
        if (statusValue is not null && statusValue is not ("DRAFT" or "SCHEDULED" or "CANCELLED" or "ARCHIVED"))
            return this.Error(400, "Choose a valid exam status.");

        var result = await assessmentStore.ExamOverviewAsync(
            role == Roles.Admin,
            me,
            courseId,
            TextInput.Clean(search),
            statusValue,
            categoryValue,
            paging
        );
        return Ok(new
        {
            items = result.Items,
            total = result.Total,
            page = paging.Page,
            pageSize = paging.PageSize,
            summary = result.Summary,
        });
    }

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
