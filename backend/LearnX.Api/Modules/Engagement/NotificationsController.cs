using System.ComponentModel.DataAnnotations;
using Dapper;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Engagement;

public sealed class NotificationRow
{
    public long Id { get; init; }
    public string Category { get; init; } = "";
    public string Title { get; init; } = "";
    public string Message { get; init; } = "";
    public string? Link { get; init; }
    public string? ReferenceType { get; init; }
    public int? ReferenceId { get; init; }
    public bool IsRead { get; init; }
    public DateTime CreatedAt { get; init; }
}

public sealed record ReadAllInput(string? Category);

public sealed record PreferenceInput([Required] string Category, bool InAppEnabled, bool EmailEnabled);

public sealed record PreferencesInput([Required, MaxLength(20)] PreferenceInput[] Preferences);

/// <summary>Module 5: the signed-in user's own notifications and preferences (API_CONTRACT.md §10.2).</summary>
[ApiController]
[Route("api/notifications")]
[Authorize]
public sealed class NotificationsController(NpgsqlDataSource db) : ControllerBase
{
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
            "SELECT id, category, title, message, link, reference_type, reference_id, is_read, created_at FROM notifications"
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

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead([FromBody] ReadAllInput? input)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE notifications SET is_read = true WHERE user_id = @me AND NOT is_read AND (@category::text IS NULL OR category = @category)",
            new { me = User.GetUserId(), category = string.IsNullOrWhiteSpace(input?.Category) ? null : input.Category }
        );
        return NoContent();
    }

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

    [HttpGet("preferences")]
    public async Task<IActionResult> Preferences() => Ok(await PreferencesAsync(User.GetUserId()));

    [HttpPut("preferences")]
    public async Task<IActionResult> SavePreferences(PreferencesInput input)
    {
        if (input.Preferences.Any(p => !NotificationService.Categories.Contains(p.Category)))
            return this.Error(400, "Unknown notification category.");
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        foreach (var p in input.Preferences.Where(p => p.Category != "SECURITY")) // SECURITY is locked on
            await conn.ExecuteAsync(
                """
                INSERT INTO notification_preferences (user_id, category, in_app_enabled, email_enabled) VALUES (@me, @Category, @InAppEnabled, @EmailEnabled)
                ON CONFLICT (user_id, category) DO UPDATE SET in_app_enabled = EXCLUDED.in_app_enabled, email_enabled = EXCLUDED.email_enabled
                """,
                new { me, p.Category, p.InAppEnabled, p.EmailEnabled }
            );
        return Ok(await PreferencesAsync(me));
    }

    private async Task<object> PreferencesAsync(int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        var saved = (
            await conn.QueryAsync<(string Category, bool InApp, bool Email)>(
                "SELECT category, in_app_enabled, email_enabled FROM notification_preferences WHERE user_id = @me",
                new { me }
            )
        ).ToDictionary(r => r.Category);
        string[] emailDefault = ["EXAM", "RESULT", "PAYMENT", "SECURITY", "ANNOUNCEMENT"];
        return NotificationService.Categories.Select(c =>
            c == "SECURITY"
                ? new { category = c, inAppEnabled = true, emailEnabled = true, locked = true }
            : saved.TryGetValue(c, out var s)
                ? new { category = c, inAppEnabled = s.InApp, emailEnabled = s.Email, locked = false }
            : new
            {
                category = c,
                inAppEnabled = true,
                emailEnabled = emailDefault.Contains(c),
                locked = false,
            }
        );
    }
}
