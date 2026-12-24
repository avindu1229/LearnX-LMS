using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Courses;

/// <summary>An admin hides a course that has a problem, or shows it again. The lecturer is told both times.</summary>
[ApiController]
[Route("api/admin/courses/{courseId:int}")]
[Authorize(Roles = Roles.Admin)]
public sealed class HideCourseController(
    CourseStore courseStore, NpgsqlDataSource db, INotificationService notifications, IActivityLogger activity
) : ControllerBase
{
    /// <summary>Hides a published course. Students and the marketplace do not see it any more.</summary>
    [HttpPost("hide")]
    public async Task<IActionResult> Hide(int courseId, HideCourseInput input)
    {
        var course = await courseStore.CourseAsync(courseId);
        if (course is null)
            return NotFound();
        if (course.Status != "PUBLISHED")
            return this.Error(409, "Only a published course can be hidden.", ErrorCodes.InvalidState);
        var reason = input.Reason.Trim();
        await SaveAsync(courseId, "ARCHIVED", reason);
        await TellLecturerAsync(course, "Your course was hidden", $"{course.Title} is hidden. Reason: {reason}");
        await activity.LogAsync(User.GetUserId(), "COURSE_HIDDEN", $"Course {course.CourseCode} hidden: {reason}");
        return NoContent();
    }

    /// <summary>Shows a hidden course again.</summary>
    [HttpPost("show")]
    public async Task<IActionResult> Show(int courseId)
    {
        var course = await courseStore.CourseAsync(courseId);
        if (course is null)
            return NotFound();
        if (course.HiddenReason is null)
            return this.Error(409, "This course is not hidden.", ErrorCodes.InvalidState);
        await SaveAsync(courseId, "PUBLISHED", null);
        await TellLecturerAsync(course, "Your course is visible again", $"Students can open {course.Title} again.");
        await activity.LogAsync(User.GetUserId(), "COURSE_SHOWN", $"Course {course.CourseCode} shown again");
        return NoContent();
    }

    /// <summary>Saves the new status and the reason.</summary>
    private async Task SaveAsync(int courseId, string status, string? reason)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE courses SET status = @status, hidden_reason = @reason, updated_at = now() WHERE id = @courseId",
            new { courseId, status, reason }
        );
    }

    /// <summary>Sends a notification to the lecturer who owns the course.</summary>
    private Task TellLecturerAsync(CourseRow course, string title, string message) =>
        notifications.NotifyAsync(
            course.LecturerId,
            new NotificationRequest("COURSE", title, message, $"/courses/{course.Id}", "COURSE", course.Id)
        );
}
