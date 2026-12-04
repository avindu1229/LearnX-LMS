using LearnX.Api.Common.Security;
using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Engagement;

public sealed class NotificationRow
{
    public long Id { get; init; }
    public string Title { get; init; } = "";
    public string Message { get; init; } = "";
    public string? Link { get; init; }
    public bool IsRead { get; init; }
    public DateTime CreatedAt { get; init; }
}

/// <summary>Module 5 starter (owner: M5): the signed-in user's own notifications.</summary>
[ApiController]
[Route("api/notifications")]
[Authorize]
public sealed class NotificationsController(NpgsqlDataSource db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Mine()
    {
        await using var conn = await db.OpenConnectionAsync();
        var me = User.GetUserId();
        var items = await conn.QueryAsync<NotificationRow>(
            "SELECT id, title, message, link, is_read, created_at FROM notifications WHERE user_id = @me ORDER BY created_at DESC LIMIT 50",
            new { me });
        var unread = await conn.ExecuteScalarAsync<int>(
            "SELECT count(*) FROM notifications WHERE user_id = @me AND NOT is_read", new { me });
        return Ok(new { items, unread });
    }

    /// <summary>"AND user_id = @me" is the ownership check: you cannot mark someone else's notification.</summary>
    [HttpPost("{id:long}/read")]
    public async Task<IActionResult> MarkRead(long id)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.ExecuteAsync(
            "UPDATE notifications SET is_read = true WHERE id = @id AND user_id = @me", new { id, me = User.GetUserId() });
        return rows == 0 ? NotFound() : NoContent();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead()
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("UPDATE notifications SET is_read = true WHERE user_id = @me AND NOT is_read", new { me = User.GetUserId() });
        return NoContent();
    }
}
