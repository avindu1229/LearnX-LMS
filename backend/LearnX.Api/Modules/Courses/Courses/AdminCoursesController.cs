namespace LearnX.Api.Modules.Courses;

/// <summary>Admins can see every course. They do not edit the content: that belongs to the lecturer.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class AdminCoursesController(CourseStore courseStore, CourseOverviewStore overview) : ControllerBase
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

    /// <summary>GET /api/admin/courses/overview: the numbers and the courses that need a look.</summary>
    [HttpGet("admin/courses/overview")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<CourseOverview> Overview() =>
        new(await overview.TotalsAsync(), await overview.NeedsLookAsync());
}
