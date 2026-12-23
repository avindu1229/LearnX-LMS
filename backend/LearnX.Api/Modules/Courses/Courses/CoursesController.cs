using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Courses: my courses, open one course, create a course.
/// A course that is not yours answers 404, so nobody can guess ids.
/// </summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class CoursesController(
    CourseStore courseStore, CourseAccess access, CourseDetailBuilder courseDetailBuilder,
    CourseCreator courseCreator, IActivityLogger activity
) : ControllerBase
{
    /// <summary>Student: courses with an ACTIVE enrolment. Lecturer: the courses they teach (not archived).</summary>
    [HttpGet("courses/mine")]
    [Authorize(Roles = Roles.StudentOrLecturer)]
    public async Task<IEnumerable<CourseSummary>> Mine() =>
        (await courseStore.MineAsync(User.GetUserId(), User.IsInRole(Roles.Lecturer))).Select(c => c.ToSummary());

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

    /// <summary>POST /api/courses: a lecturer makes a new course for themselves.</summary>
    [HttpPost("courses")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Create(CourseInput input)
    {
        var me = User.GetUserId();
        try
        {
            // A lecturer always creates courses for themselves.
            if (await courseCreator.CreateAsync(input, me) is not int id)
                return this.Error(400, "Choose a subject.");
            await activity.LogAsync(
                me, "COURSE_CREATED", $"Course {input.CourseCode.Trim().ToUpperInvariant()} created"
            );
            return StatusCode(
                201,
                await courseDetailBuilder.DetailAsync((await courseStore.CourseAsync(id))!, me, User.GetRole())
            );
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "This course code is already used.", ErrorCodes.Duplicate);
        }
    }
}
