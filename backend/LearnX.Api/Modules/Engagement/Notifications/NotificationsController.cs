namespace LearnX.Api.Modules.Engagement;

/// <summary>My notifications: list, count, mark as read and delete.</summary>
[ApiController]
[Route("api/notifications")]
[Authorize]
public sealed class NotificationsController(NpgsqlDataSource db) : ControllerBase
{
    /// <summary>My notifications, newest first.</summary>
    [HttpGet]
    public async Task<IActionResult> Mine(
        [FromQuery] string? category,
        [FromQuery] bool unreadOnly,
        [FromQuery] PageQuery paging
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        var p = new
        {
            me = User.GetUserId(),
            category = string.IsNullOrWhiteSpace(category) ? null : category,
            unreadOnly,
            paging.Limit,
            paging.Offset,
        };
        const string where =
            " WHERE user_id = @me AND (@category::text IS NULL OR category = @category) AND (NOT @unreadOnly OR NOT is_read)";
        var items = await conn.QueryAsync<NotificationRow>(
            """
            SELECT id, category, title, message, link, reference_type, reference_id, is_read, created_at
            FROM notifications
            """
                + where
                + " ORDER BY created_at DESC, id DESC LIMIT @Limit OFFSET @Offset",
            p
        );
        var total = await conn.ExecuteScalarAsync<int>("SELECT count(*)::int FROM notifications" + where, p);
        var unread = await conn.ExecuteScalarAsync<int>(
            "SELECT count(*)::int FROM notifications WHERE user_id = @me AND NOT is_read",
            p
        );
        return Ok(new { items, unread, total, page = paging.Page, pageSize = paging.PageSize });
    }

    /// <summary>The number on the bell.</summary>
    [HttpGet("unread-count")]
    public async Task<IActionResult> UnreadCount()
    {
        await using var conn = await db.OpenConnectionAsync();
        return Ok(
            new
            {
                unread = await conn.ExecuteScalarAsync<int>(
                    "SELECT count(*)::int FROM notifications WHERE user_id = @me AND NOT is_read",
                    new { me = User.GetUserId() }
                ),
            }
        );
    }

    /// <summary>"AND user_id = @me" is the ownership check: you cannot mark someone else's notification.</summary>
    [HttpPost("{id:long}/read")]
    public async Task<IActionResult> MarkRead(long id)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.ExecuteAsync(
            "UPDATE notifications SET is_read = true WHERE id = @id AND user_id = @me",
            new { id, me = User.GetUserId() }
        );
        return rows == 0 ? NotFound() : NoContent();
    }

    /// <summary>Marks all as read.</summary>
    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead([FromBody] ReadAllInput? input)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE notifications SET is_read = true WHERE user_id = @me AND NOT is_read
              AND (@category::text IS NULL OR category = @category)
            """,
            new { me = User.GetUserId(), category = string.IsNullOrWhiteSpace(input?.Category) ? null : input.Category }
        );
        return NoContent();
    }

    /// <summary>Removes one notification.</summary>
    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Delete(long id)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.ExecuteAsync(
            "DELETE FROM notifications WHERE id = @id AND user_id = @me",
            new { id, me = User.GetUserId() }
        );
        return rows == 0 ? NotFound() : NoContent();
    }
}
