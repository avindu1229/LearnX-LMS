namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Courses: my courses, and open one course. Only an admin creates courses.
/// A course that is not yours answers 404, so nobody can guess ids.
/// </summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class CoursesController(
    CourseStore courseStore, CourseAccess access, CourseDetailBuilder courseDetailBuilder
) : ControllerBase
{
    /// <summary>Student: courses with an ACTIVE enrolment. Lecturer: the courses they teach (not archived).</summary>
    [HttpGet("courses/mine")]
    [Authorize(Roles = Roles.StudentOrLecturer)]
    public async Task<IEnumerable<CourseSummary>> Mine() =>
        (await courseStore.MineAsync(User.GetUserId(), User.IsInRole(Roles.Lecturer))).Select(c => c.ToSummary());

    /// <summary>The courses that this lecturer archived. The lecturer can put them back.</summary>
    [HttpGet("courses/mine/archived")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IEnumerable<CourseSummary>> Archived() =>
        (await courseStore.ArchivedAsync(User.GetUserId())).Select(c => c.ToSummary());

    /// <summary>GET /api/courses/{id}: one course with its topics.</summary>
    [HttpGet("courses/{courseId:int}")]
    public async Task<IActionResult> Get(int courseId)
    {
        var me = User.GetUserId();
        var role = User.GetRole();
        if (!await access.CanViewCourseAsync(courseId, me, role))
            return NotFound();
        var course = await courseStore.CourseAsync(courseId);
        if (course is null)
            return NotFound();
        if (role == Roles.Student && course.Status != "PUBLISHED")
            return NotFound();
        return Ok(await courseDetailBuilder.DetailAsync(course, me, role));
    }
}
