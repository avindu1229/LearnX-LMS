namespace LearnX.Api.Modules.Engagement;

/// <summary>All badges, and how close the student is to each one.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class BadgesController(NpgsqlDataSource db) : ControllerBase
{
    /// <summary>All badges, and which ones I have.</summary>
    [HttpGet("me/badges")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Badges()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<(
            int Id, string Code, string Name, string Description, string Icon, string Type, int Target,
            DateTime? EarnedAt
        )>(
            """
            SELECT b.id, b.code, b.name, b.description, b.icon, b.criteria_type, b.criteria_value, sb.earned_at
            FROM badges b LEFT JOIN student_badges sb ON sb.badge_id = b.id AND sb.student_id = @me
            ORDER BY b.id
            """,
            new { me }
        );
        var progress = await BadgeProgressAsync(conn, me);
        return Ok(
            rows.Select(b =>
            {
                // "Improved result" has no counter: it is simply done or not done.
                var target = b.Type == "RESULT_IMPROVED_BY" ? 1 : b.Target;
                var current = b.EarnedAt is not null ? target : Math.Min(progress.GetValueOrDefault(b.Type), target);
                return new
                {
                    id = b.Id,
                    code = b.Code,
                    name = b.Name,
                    description = b.Description,
                    icon = b.Icon,
                    earned = b.EarnedAt is not null,
                    earnedAt = b.EarnedAt,
                    progress = new { current, target },
                };
            })
        );
    }

    /// <summary>How far the student is for every kind of badge rule, for example STREAK_DAYS = 5.</summary>
    private static async Task<Dictionary<string, int>> BadgeProgressAsync(NpgsqlConnection conn, int me)
    {
        var rows = await conn.QueryAsync<(string Type, int Count)>(
            """
            SELECT 'ACTIVITY_COUNT', count(*)::int FROM point_transactions WHERE student_id = @me
            UNION ALL
            SELECT 'STREAK_DAYS', COALESCE((SELECT longest_streak FROM streaks WHERE student_id = @me), 0)
            UNION ALL
            SELECT 'ACTIVE_COURSES', count(*)::int FROM enrollments WHERE student_id = @me AND status = 'ACTIVE'
            UNION ALL
            SELECT 'FLASHCARD_DAYS', count(DISTINCT source_id)::int FROM point_transactions
            WHERE student_id = @me AND activity = 'FLASHCARDS_REVIEWED'
            UNION ALL
            SELECT 'RESULTS_AT_LEAST_80', count(*)::int FROM v_exam_results WHERE student_id = @me
              AND percentage >= 80
            """,
            new { me }
        );
        return rows.ToDictionary(r => r.Type, r => r.Count);
    }
}
