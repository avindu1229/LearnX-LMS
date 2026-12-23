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
    NpgsqlDataSource db, IActivityLogger activity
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

    /// <summary>POST /api/courses: a new course.</summary>
    [HttpPost("courses")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Create(CourseInput input)
    {
        var me = User.GetUserId();
        int lecturerId;
        if (User.IsInRole(Roles.Admin))
        {
            if (input.LecturerId is not int chosen || !await courseDetailBuilder.IsActiveLecturerAsync(chosen))
                return this.Error(400, "Choose an approved, active lecturer for this course.");
            lecturerId = chosen;
        }
        else
            lecturerId = me; // a lecturer always creates courses for themselves

        await using var conn = await db.OpenConnectionAsync();
        if (
            !await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS (SELECT 1 FROM subjects WHERE id = @SubjectId)",
                new { input.SubjectId }
            )
        )
            return this.Error(400, "Choose a subject.");
        try
        {
            var id = await conn.ExecuteScalarAsync<int>(
                """
                INSERT INTO courses (subject_id, lecturer_id, course_code, title, description, semester,
                    academic_year, price_lkr, status)
                VALUES (@SubjectId, @lecturerId, upper(@Code), @Title, @Description, @Semester, @AcademicYear,
                    @PriceLkr, 'DRAFT')
                RETURNING id
                """,
                new
                {
                    input.SubjectId,
                    lecturerId,
                    Code = input.CourseCode.Trim(),
                    Title = input.Title.Trim(),
                    Description = TextInput.Clean(input.Description),
                    Semester = TextInput.Clean(input.Semester),
                    AcademicYear = TextInput.Clean(input.AcademicYear),
                    input.PriceLkr,
                }
            );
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
