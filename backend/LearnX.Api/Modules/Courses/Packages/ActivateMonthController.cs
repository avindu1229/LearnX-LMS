using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// An admin activates one month of a course for a student, in every class of the course.
/// For example after the student sent a payment receipt on WhatsApp.
/// </summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Admin)]
public sealed class ActivateMonthController(
    CourseStore courseStore, IMonthAccessService monthAccess, NpgsqlDataSource db,
    INotificationService notifications, IActivityLogger activity
) : ControllerBase
{
    /// <summary>POST /api/admin/courses/{courseId}/month-access: opens the month. It stays open for ever.</summary>
    [HttpPost("admin/courses/{courseId:int}/month-access")]
    public async Task<IActionResult> Activate(int courseId, ActivateMonthInput input)
    {
        if (await courseStore.CourseAsync(courseId) is not { } course)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var isStudent = await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM users WHERE id = @StudentId AND role = 'student' AND status = 'ACTIVE')",
            input
        );
        if (!isStudent)
            return this.Error(400, "Choose an active student.");
        var classes = await conn.QueryAsync<int>("SELECT id FROM course_packages WHERE course_id = @courseId", new { courseId });
        if (!classes.Any())
            return this.Error(409, "This course has no class yet. Add one first.", ErrorCodes.InvalidState);

        await using var tx = await conn.BeginTransactionAsync();
        foreach (var classId in classes)
            await monthAccess.OpenAsync(conn, tx, input.StudentId, classId, input.Period, "ADMIN");
        await tx.CommitAsync();

        var what = $"{course.Title}, {input.Period}";
        await notifications.NotifyAsync(
            input.StudentId,
            new NotificationRequest(
                "COURSE", "A new month is open", $"You can now learn {what}.",
                $"/courses/{courseId}", "COURSE", courseId
            )
        );
        await activity.LogAsync(input.StudentId, "MONTH_OPENED", $"Opened {what}", User.GetUserId());
        return StatusCode(201, new { message = "The month is open." });
    }
}
