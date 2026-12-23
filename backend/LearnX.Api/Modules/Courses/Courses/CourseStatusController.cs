using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Courses;

/// <summary>The lecturer publishes their own course when the content is ready, or archives it.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class CourseStatusController(
    CourseAccess access, CourseDetailBuilder courseDetailBuilder, NpgsqlDataSource db,
    CourseStore courseStore, IActivityLogger activity
) : ControllerBase
{
    /// <summary>DRAFT → PUBLISHED → ARCHIVED (and back). Publishing needs at least one topic.</summary>
    [HttpPost("courses/{courseId:int}/status")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> SetStatus(int courseId, CourseStatusInput input)
    {
        var me = User.GetUserId();
        if (!await access.CanManageCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        var course = (await courseStore.CourseAsync(courseId))!;
        if (course.HiddenReason is not null)
            return this.Error(409, "An admin has hidden this course. Contact the admin.", ErrorCodes.InvalidState);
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
