using LearnX.Api.Common.Notifications;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Write, change and delete announcements. A lecturer can only write to their own courses.</summary>
[ApiController]
[Route("api/announcements")]
[Authorize]
public sealed class EditAnnouncementController(
    NpgsqlDataSource db, INotificationService notifications, AnnouncementStore announcementStore,
    CourseAccess access
) : ControllerBase
{
    [HttpPost]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Create(AnnouncementInput input)
    {
        if (await CheckTargetAsync(input) is { } problem)
            return problem;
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

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Update(int id, AnnouncementInput input)
    {
        var row = await announcementStore.LoadAsync(id, User, false);
        if (row is null || !AnnouncementStore.CanEdit(row, User))
            return NotFound();
        if (input.CourseId != row.CourseId)
            return this.Error(400, "The course of an announcement cannot change. Post a new one instead.");
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE announcements SET title = @title, content = @content, priority = @Priority, expires_at = @expires, updated_at = now() WHERE id = @id",
            new
            {
                id, title = input.Title.Trim(), content = input.Content.Trim(), input.Priority,
                expires = input.ExpiresAt?.ToUniversalTime(),
            }
        );
        return Ok(AnnouncementStore.ToDto((await announcementStore.LoadAsync(id, User, false))!, User));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Delete(int id)
    {
        var row = await announcementStore.LoadAsync(id, User, false);
        if (row is null || !AnnouncementStore.CanEdit(row, User))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM announcements WHERE id = @id", new { id });
        return NoContent();
    }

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
