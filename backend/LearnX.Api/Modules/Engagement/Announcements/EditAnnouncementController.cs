namespace LearnX.Api.Modules.Engagement;

/// <summary>Change or delete an announcement.</summary>
[ApiController]
[Route("api/announcements")]
[Authorize]
public sealed class EditAnnouncementController(
    AnnouncementStore announcementStore, NpgsqlDataSource db, AnnouncementNotifier notifier
) : ControllerBase
{
    /// <summary>Saves changes to an announcement, and tells the readers when they can see a difference.</summary>
    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Update(int id, AnnouncementInput input)
    {
        var row = await announcementStore.LoadAsync(id, User, false);
        if (row is null || !AnnouncementStore.CanEdit(row, User))
            return NotFound();
        if (input.CourseId != row.CourseId)
            return this.Error(400, "The course of an announcement cannot change. Post a new one instead.");
        if (AnnouncementStore.HidesTooEarly(input, row.PublishedAt))
            return this.Error(400, AnnouncementStore.TooEarlyText);
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE announcements SET title = @title, content = @content, priority = @Priority,
                expires_at = @expires, updated_at = now() WHERE id = @id
            """,
            new
            {
                id, title = input.Title.Trim(), content = input.Content.Trim(), input.Priority,
                expires = input.ExpiresAt?.ToUniversalTime(),
            }
        );
        if (ReadersSeeChange(row, input))
            await notifier.TellAsync(id, input, User.GetUserId(), changed: true);
        return Ok(AnnouncementStore.ToDto((await announcementStore.LoadAsync(id, User, false))!, User));
    }

    /// <summary>
    /// True for a new title, text or priority. Not when only the "Hide after" day changed,
    /// and not when the announcement is hidden already.
    /// </summary>
    private static bool ReadersSeeChange(AnnouncementRow old, AnnouncementInput input) =>
        (input.ExpiresAt is null || input.ExpiresAt.Value.ToUniversalTime() > DateTime.UtcNow)
        && (old.Title != input.Title.Trim() || old.Content != input.Content.Trim() || old.Priority != input.Priority);

    /// <summary>Removes an announcement, and its notifications for everybody.</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Delete(int id)
    {
        var row = await announcementStore.LoadAsync(id, User, false);
        if (row is null || !AnnouncementStore.CanEdit(row, User))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            """
            DELETE FROM notifications WHERE reference_type = 'ANNOUNCEMENT' AND reference_id = @id;
            DELETE FROM announcements WHERE id = @id;
            """,
            new { id },
            tx
        );
        await tx.CommitAsync();
        return NoContent();
    }
}
