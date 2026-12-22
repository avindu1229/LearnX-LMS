namespace LearnX.Api.Modules.Engagement;

/// <summary>The student's XP: level, totals and history.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class PointsController(NpgsqlDataSource db) : ControllerBase
{
    /// <summary>My XP, level and streak.</summary>
    [HttpGet("me/engagement")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Summary()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var xp = await conn.ExecuteScalarAsync<int>(
            "SELECT COALESCE(sum(points), 0)::int FROM point_transactions WHERE student_id = @me",
            new { me }
        );
        var s = await conn.QuerySingleOrDefaultAsync<(int Current, int Longest, DateOnly? Last)?>(
            "SELECT current_streak, longest_streak, last_activity_date FROM streaks WHERE student_id = @me",
            new { me }
        );
        var today = await conn.ExecuteScalarAsync<DateOnly>("SELECT (now() AT TIME ZONE 'Asia/Colombo')::date");
        // A streak only counts if the student learned today or yesterday.
        var current = s is { } st && st.Last >= today.AddDays(-1) ? st.Current : 0;
        var (level, cur, target) = EngagementRules.Level(xp);
        var badges = await conn.QuerySingleAsync<(int Earned, int Total)>(
            """
            SELECT (SELECT count(*)::int FROM student_badges WHERE student_id = @me),
                (SELECT count(*)::int FROM badges)
            """,
            new { me }
        );
        var week = await conn.ExecuteScalarAsync<int>(
            """
            SELECT COALESCE(sum(points), 0)::int FROM point_transactions WHERE student_id = @me
              AND created_at > now() - interval '7 days'
            """,
            new { me }
        );
        return Ok(
            new
            {
                xp,
                level,
                levelProgress = new { current = cur, target },
                currentStreak = current,
                longestStreak = s?.Longest ?? 0,
                lastActivityDate = s?.Last,
                badgesEarned = badges.Earned,
                badgesTotal = badges.Total,
                xpThisWeek = week,
            }
        );
    }

    /// <summary>Where my XP came from.</summary>
    [HttpGet("me/points/history")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Points([FromQuery] PageQuery paging)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>(
            "SELECT count(*)::int FROM point_transactions WHERE student_id = @me",
            new { me }
        );
        var rows = (
            await conn.QueryAsync<(
                long Id, int Points, string SourceType, int SourceId, string Description,
                DateTime CreatedAt
            )>(
                """
                SELECT id, points, source_type, source_id, description, created_at FROM point_transactions
                WHERE student_id = @me
                ORDER BY created_at DESC, id DESC LIMIT @Limit OFFSET @Offset
                """,
                new { me, paging.Limit, paging.Offset }
            )
        )
            .Select(r => new
            {
                id = r.Id, points = r.Points, sourceType = r.SourceType, sourceId = r.SourceId,
                description = r.Description, createdAt = r.CreatedAt,
            })
            .ToList();
        return Ok(paging.ToResult(rows, total));
    }
}
