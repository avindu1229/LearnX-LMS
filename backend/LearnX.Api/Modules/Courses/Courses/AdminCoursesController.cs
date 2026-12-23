namespace LearnX.Api.Modules.Courses;

/// <summary>Course list for admins, and the lecturers they can choose for a course.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class AdminCoursesController(CourseStore courseStore, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>GET /api/admin/courses: search all courses.</summary>
    [HttpGet("admin/courses")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<PagedResult<CourseSummary>> AdminCourses(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] int? subjectId,
        [FromQuery] int? lecturerId,
        [FromQuery] PageQuery paging
    ) =>
        await courseStore.SearchAsync(
            search,
            status is "DRAFT" or "PUBLISHED" or "ARCHIVED" ? status : null,
            subjectId,
            lecturerId,
            paging
        );

    /// <summary>Lecturers to choose from when an admin creates or reassigns a course (names only).</summary>
    [HttpGet("admin/lecturer-options")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IEnumerable<PersonRef>> LecturerOptions()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<PersonRef>(
            """
            SELECT u.id, u.full_name FROM users u JOIN lecturer_profiles lp ON lp.user_id = u.id
            WHERE u.role = 'lecturer' AND u.status = 'ACTIVE' AND lp.approval_status = 'APPROVED'
            ORDER BY u.full_name
            """
        );
    }
}
