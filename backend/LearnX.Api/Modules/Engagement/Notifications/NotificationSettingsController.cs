using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Which kinds of notifications the user wants. Security messages are always on.</summary>
[ApiController]
[Route("api/notifications")]
[Authorize]
public sealed class NotificationSettingsController(NpgsqlDataSource db) : ControllerBase
{
    /// <summary>Which notifications I want to get.</summary>
    [HttpGet("preferences")]
    public async Task<IActionResult> Preferences() => Ok(await PreferencesAsync(User.GetUserId()));

    /// <summary>Saves which notifications I want to get.</summary>
    [HttpPut("preferences")]
    public async Task<IActionResult> SavePreferences(PreferencesInput input)
    {
        if (input.Preferences.Any(p => !NotificationSql.Categories.Contains(p.Category)))
            return this.Error(400, "Unknown notification category.");
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        foreach (var p in input.Preferences.Where(p => p.Category != "SECURITY")) // SECURITY is locked on
            await conn.ExecuteAsync(
                """
                INSERT INTO notification_preferences (user_id, category, in_app_enabled, email_enabled)
                VALUES (@me, @Category, @InAppEnabled, @EmailEnabled)
                ON CONFLICT (user_id, category) DO UPDATE
                SET in_app_enabled = EXCLUDED.in_app_enabled, email_enabled = EXCLUDED.email_enabled
                """,
                new { me, p.Category, p.InAppEnabled, p.EmailEnabled }
            );
        return Ok(await PreferencesAsync(me));
    }

    /// <summary>Every kind of notification, on or off.</summary>
    private async Task<object> PreferencesAsync(int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        var saved = (
            await conn.QueryAsync<(string Category, bool InApp, bool Email)>(
                """
                SELECT category, in_app_enabled, email_enabled FROM notification_preferences WHERE user_id = @me
                """,
                new { me }
            )
        ).ToDictionary(r => r.Category);
        string[] emailDefault = ["EXAM", "RESULT", "PAYMENT", "SECURITY", "ANNOUNCEMENT"];
        return NotificationSql.Categories.Select(c =>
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
