namespace LearnX.Api.Modules.Engagement;

/// <summary>Learning days in a row, for the calendar.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class StreakController(NpgsqlDataSource db) : ControllerBase
{
    /// <summary>Learning days for the study heatmap (Sri Lanka dates).</summary>
    [HttpGet("me/streak")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Streak([FromQuery] int days = 84)
    {
        days = Math.Clamp(days, 7, 366);
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<(DateOnly Day, int Activities)>(
            """
            SELECT d::date, COALESCE(l.activities, 0)
            FROM generate_series((now() AT TIME ZONE 'Asia/Colombo')::date - (@days - 1),
                (now() AT TIME ZONE 'Asia/Colombo')::date, interval '1 day') d
            LEFT JOIN learning_days l ON l.student_id = @me AND l.day = d::date ORDER BY 1
            """,
            new { me, days }
        );
        var s = await conn.QuerySingleOrDefaultAsync<(int Current, int Longest)?>(
            "SELECT current_streak, longest_streak FROM streaks WHERE student_id = @me",
            new { me }
        );
        var list = rows.ToList();
        var lastTwo = list.TakeLast(2).Any(d => d.Activities > 0);
        return Ok(
            new
            {
                currentStreak = lastTwo ? s?.Current ?? 0 : 0,
                longestStreak = s?.Longest ?? 0,
                days = list.Select(d => new { date = d.Day, activities = d.Activities }),
            }
        );
    }
}
