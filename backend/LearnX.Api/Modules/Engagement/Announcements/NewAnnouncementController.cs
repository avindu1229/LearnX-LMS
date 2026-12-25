using LearnX.Api.Common.Notifications;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Write a new announcement. A lecturer can only write to their own courses.</summary>
[ApiController]
[Route("api/announcements")]
[Authorize]
public sealed class NewAnnouncementController(
    NpgsqlDataSource db, INotificationService notifications, AnnouncementStore announcementStore,
    CourseAccess access
) : ControllerBase
{
    /// <summary>Writes a new announcement.</summary>
    [HttpPost]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Create(AnnouncementInput input)
    {
        if (await CheckTargetAsync(input) is { } problem)
            return problem;
        if (AnnouncementStore.HidesTooEarly(input, DateTime.UtcNow))
            return this.Error(400, AnnouncementStore.TooEarlyText);
        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO announcements (course_id, author_id, title, content, priority, expires_at)
            VALUES (@CourseId, @me, @title, @content, @Priority, @expires) RETURNING id
            """,
            new
            {
                input.CourseId, me = User.GetUserId(), title = input.Title.Trim(),
                content = input.Content.Trim(), input.Priority,
                expires = input.ExpiresAt?.ToUniversalTime(),
            }
        );
        var request = new NotificationRequest(
            "ANNOUNCEMENT",
            input.Priority == "NORMAL"
                ? "New announcement"
                : $"{input.Priority[0]}{input.Priority[1..].ToLowerInvariant()} announcement",
            input.Title.Trim(),
            "/announcements",
            "ANNOUNCEMENT",
            id,
            Email: input.SendEmail && input.Priority != "NORMAL"
        );
        if (input.CourseId is { } cid)
            await notifications.NotifyCourseStudentsAsync(cid, request);
        else
        {
            var everyone = await conn.QueryAsync<int>(
                "SELECT id FROM users WHERE status = 'ACTIVE' AND id <> @me",
                new { me = User.GetUserId() }
            );
            await notifications.NotifyManyAsync(everyone, request);
        }
        return StatusCode(201, AnnouncementStore.ToDto((await announcementStore.LoadAsync(id, User, false))!, User));
    }

    /// <summary>Lecturers may only write to their own courses. Returns an error, or null when it is fine.</summary>
    private async Task<IActionResult?> CheckTargetAsync(AnnouncementInput input)
    {
        var role = User.GetRole();
        if (input.CourseId is null)
            return role == Roles.Admin ? null : this.Error(400, "Choose one of your courses.");
        if (role == Roles.Admin)
            return await access.CanManageCourseAsync(input.CourseId.Value, User.GetUserId(), role) ? null : NotFound();
        return await access.IsCourseLecturerAsync(input.CourseId.Value, User.GetUserId()) ? null : NotFound();
    }
}
