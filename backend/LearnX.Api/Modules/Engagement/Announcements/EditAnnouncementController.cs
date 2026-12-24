namespace LearnX.Api.Modules.Engagement;

/// <summary>Change or delete an announcement.</summary>
[ApiController]
[Route("api/announcements")]
[Authorize]
public sealed class EditAnnouncementController(AnnouncementStore announcementStore, NpgsqlDataSource db)
    : ControllerBase
{
    /// <summary>Saves changes to an announcement.</summary>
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
        return Ok(AnnouncementStore.ToDto((await announcementStore.LoadAsync(id, User, false))!, User));
    }

    /// <summary>Removes an announcement.</summary>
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
}
