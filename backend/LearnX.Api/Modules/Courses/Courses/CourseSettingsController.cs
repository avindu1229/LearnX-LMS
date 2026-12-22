using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Courses;

/// <summary>Change a course: edit its details, or publish and archive it.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class CourseSettingsController(
    CourseAccess access, CourseDetailBuilder courseDetailBuilder, NpgsqlDataSource db,
    CourseStore courseStore, IActivityLogger activity
) : ControllerBase
{
    /// <summary>PUT /api/courses/{id}: save changes to a course.</summary>
    [HttpPut("courses/{courseId:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Update(int courseId, CourseInput input)
    {
        var me = User.GetUserId();
        if (!await access.CanManageCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        int? newLecturer = null;
        if (User.IsInRole(Roles.Admin) && input.LecturerId is int chosen)
        {
            if (!await courseDetailBuilder.IsActiveLecturerAsync(chosen))
                return this.Error(400, "Choose an approved, active lecturer for this course.");
            newLecturer = chosen;
        }
        await using var conn = await db.OpenConnectionAsync();
        try
        {
            await conn.ExecuteAsync(
                """
                UPDATE courses SET subject_id = @SubjectId, course_code = upper(@Code), title = @Title,
                    description = @Description, semester = @Semester, academic_year = @AcademicYear,
                    price_lkr = @PriceLkr, lecturer_id = COALESCE(@newLecturer, lecturer_id), updated_at = now()
                WHERE id = @courseId
                """,
                new
                {
                    courseId,
                    input.SubjectId,
                    Code = input.CourseCode.Trim(),
                    Title = input.Title.Trim(),
                    Description = TextInput.Clean(input.Description),
                    Semester = TextInput.Clean(input.Semester),
                    AcademicYear = TextInput.Clean(input.AcademicYear),
                    input.PriceLkr,
                    newLecturer,
                }
            );
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "This course code is already used.", ErrorCodes.Duplicate);
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.ForeignKeyViolation)
        {
            return this.Error(400, "Choose a subject.");
        }
        return Ok(
            await courseDetailBuilder.DetailAsync((await courseStore.CourseAsync(courseId))!, me, User.GetRole())
        );
    }

    /// <summary>DRAFT → PUBLISHED → ARCHIVED (and back). Publishing needs at least one topic.</summary>
    [HttpPost("courses/{courseId:int}/status")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> SetStatus(int courseId, CourseStatusInput input)
    {
        var me = User.GetUserId();
        if (!await access.CanManageCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        var course = (await courseStore.CourseAsync(courseId))!;
        if (input.Status == "PUBLISHED" && course.TopicCount == 0)
            return this.Error(409, "Add at least one topic before publishing the course.", ErrorCodes.InvalidState);
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE courses SET status = @Status, updated_at = now() WHERE id = @courseId",
            new { courseId, input.Status }
        );
        await activity.LogAsync(me, "COURSE_STATUS", $"Course {course.CourseCode} set to {input.Status}");
        return Ok(
            await courseDetailBuilder.DetailAsync((await courseStore.CourseAsync(courseId))!, me, User.GetRole())
        );
    }
}
