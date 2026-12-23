using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Courses;

/// <summary>An admin opens one month of a course for a student by hand (scholarships, special cases).</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Admin)]
public sealed class OpenMonthController(
    PackageStore packageStore, CourseStore courseStore, IMonthAccessService monthAccess, NpgsqlDataSource db,
    INotificationService notifications, IActivityLogger activity
) : ControllerBase
{
    /// <summary>POST /api/admin/month-access: opens the month. It stays open for ever.</summary>
    [HttpPost("admin/month-access")]
    public async Task<IActionResult> Open(OpenMonthInput input)
    {
        var package = await packageStore.PackageAsync(input.PackageId);
        if (package is null || !await IsActiveStudentAsync(input.StudentId))
            return this.Error(400, "Choose an active student and an existing package.");

        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        await monthAccess.OpenAsync(conn, tx, input.StudentId, input.PackageId, input.Period, "ADMIN");
        await tx.CommitAsync();

        var course = (await courseStore.CourseAsync(package.CourseId))!;
        var what = $"{course.Title}, {package.Name}, {input.Period}";
        await notifications.NotifyAsync(
            input.StudentId,
            new NotificationRequest(
                "COURSE", "A new month is open", $"You can now learn {what}.",
                $"/courses/{course.Id}", "COURSE", course.Id
            )
        );
        await activity.LogAsync(input.StudentId, "MONTH_OPENED", $"Opened {what}", User.GetUserId());
        return StatusCode(201, new { message = "The month is open." });
    }

    /// <summary>True when this is a student with an active account.</summary>
    private async Task<bool> IsActiveStudentAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM users WHERE id = @id AND role = 'student' AND status = 'ACTIVE')",
            new { id }
        );
    }
}
