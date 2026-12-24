using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Courses;

/// <summary>An admin changes the details of a lecturer's course, or removes a lecturer who has not started.</summary>
[ApiController]
[Route("api/admin/courses/{courseId:int}")]
[Authorize(Roles = Roles.Admin)]
public sealed class EditCourseController(NpgsqlDataSource db, CourseStore courseStore, IActivityLogger activity)
    : ControllerBase
{
    /// <summary>PUT /api/admin/courses/{id}: saves the title, code, grade and description.</summary>
    [HttpPut]
    public async Task<IActionResult> Update(int courseId, CourseInput input)
    {
        const string sql = """
            UPDATE courses SET course_code = upper(@Code), title = @Title, description = @Description,
                grade = @Grade::smallint, semester = @Semester, academic_year = @AcademicYear, updated_at = now()
            WHERE id = @courseId
            """;
        var values = new
        {
            courseId,
            Code = input.CourseCode.Trim(),
            Title = input.Title.Trim(),
            Description = TextInput.Clean(input.Description),
            input.Grade,
            Semester = TextInput.Clean(input.Semester),
            AcademicYear = TextInput.Clean(input.AcademicYear),
        };
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            var changed = await conn.ExecuteAsync(sql, values);
            return changed == 0 ? NotFound() : Ok((await courseStore.CourseAsync(courseId))!.ToSummary());
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "This course code is already used.", ErrorCodes.Duplicate);
        }
    }

    /// <summary>DELETE /api/admin/courses/{id}: only while there are no topics, students or prices.</summary>
    [HttpDelete]
    public async Task<IActionResult> Remove(int courseId)
    {
        if (await courseStore.CourseAsync(courseId) is not { } course)
            return NotFound();
        const string inUse = "This lecturer already has topics, students or prices here. Hide the course instead.";
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            // Topics and live classes would be deleted together with the course, so look for them first.
            var deleted = await conn.ExecuteAsync(
                """
                DELETE FROM courses c WHERE c.id = @courseId
                    AND NOT EXISTS (SELECT 1 FROM course_topics t WHERE t.course_id = c.id)
                    AND NOT EXISTS (SELECT 1 FROM live_classes l WHERE l.course_id = c.id)
                """,
                new { courseId }
            );
            if (deleted == 0)
                return this.Error(409, inUse, ErrorCodes.InUse);
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.ForeignKeyViolation)
        {
            return this.Error(409, inUse, ErrorCodes.InUse);
        }
        var text = $"{course.LecturerName} was removed from {course.Title}";
        await activity.LogAsync(User.GetUserId(), "COURSE_REMOVED", text);
        return NoContent();
    }
}
