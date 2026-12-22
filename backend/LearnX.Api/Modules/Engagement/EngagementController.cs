using Dapper;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Module 5: XP, levels, streaks, badges and leaderboards (API_CONTRACT.md §10.4). Leaderboards never show marks or emails.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class EngagementController(NpgsqlDataSource db, CourseAccess access) : ControllerBase
{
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
            "SELECT (SELECT count(*)::int FROM student_badges WHERE student_id = @me), (SELECT count(*)::int FROM badges)",
            new { me }
        );
        var week = await conn.ExecuteScalarAsync<int>(
            "SELECT COALESCE(sum(points), 0)::int FROM point_transactions WHERE student_id = @me AND created_at > now() - interval '7 days'",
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
                SELECT id, points, source_type, source_id, description, created_at FROM point_transactions WHERE student_id = @me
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
            FROM generate_series((now() AT TIME ZONE 'Asia/Colombo')::date - (@days - 1), (now() AT TIME ZONE 'Asia/Colombo')::date, interval '1 day') d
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
            FROM badges b LEFT JOIN student_badges sb ON sb.badge_id = b.id AND sb.student_id = @me ORDER BY b.id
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
                    id = b.Id, code = b.Code, name = b.Name, description = b.Description, icon = b.Icon,
                    earned = b.EarnedAt is not null, earnedAt = b.EarnedAt,
                    progress = new { current, target },
                };
            })
        );
    }

    /// <summary>XP earned from this course's activities. Names are shortened ("Kasun P."); no marks, no emails.</summary>
    [HttpGet("courses/{courseId:int}/leaderboard")]
    public async Task<IActionResult> Leaderboard(int courseId, [FromQuery] string? period)
    {
        var me = User.GetUserId();
        if (!await access.CanViewCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        var since = period switch
        {
            "WEEK" => DateTime.UtcNow.AddDays(-7),
            "MONTH" => DateTime.UtcNow.AddDays(-30),
            _ => DateTime.MinValue.ToUniversalTime(),
        };
        await using var conn = await db.OpenConnectionAsync();
        var rows = (
            await conn.QueryAsync<(int StudentId, string FullName, int Xp)>(
                """
                SELECT u.id, u.full_name, sum(p.points)::int AS xp
                FROM point_transactions p JOIN users u ON u.id = p.student_id
                JOIN enrollments e ON e.student_id = p.student_id AND e.course_id = p.course_id AND e.status = 'ACTIVE'
                WHERE p.course_id = @courseId AND p.created_at >= @since
                GROUP BY u.id, u.full_name HAVING sum(p.points) > 0 ORDER BY xp DESC, u.id
                """,
                new { courseId, since }
            )
        ).ToList();
        var ranked = rows.Select((r, i) => (Rank: i + 1, r.StudentId, r.FullName, r.Xp)).ToList();
        var mine = ranked.FirstOrDefault(r => r.StudentId == me);
        return Ok(
            new
            {
                entries = ranked
                    .Take(20)
                    .Select(r => new
                    {
                        rank = r.Rank,
                        displayName = EngagementRules.DisplayName(r.FullName),
                        initials = EngagementRules.Initials(r.FullName),
                        xp = r.Xp,
                        isMe = r.StudentId == me,
                    }),
                me = mine.Rank > 0 ? new { rank = mine.Rank, xp = mine.Xp } : null,
            }
        );
    }

    [HttpGet("lecturer/courses/{courseId:int}/engagement")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> CourseEngagement(int courseId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var r = await conn.QuerySingleAsync<(int Active, decimal AvgStreak, int Xp)>(
            """
            SELECT (SELECT count(DISTINCT p.student_id)::int FROM point_transactions p WHERE p.course_id = @courseId AND p.created_at > now() - interval '7 days'),
                   COALESCE((SELECT round(avg(s.current_streak), 1) FROM streaks s JOIN enrollments e ON e.student_id = s.student_id
                             WHERE e.course_id = @courseId AND e.status = 'ACTIVE'), 0),
                   (SELECT COALESCE(sum(points), 0)::int FROM point_transactions WHERE course_id = @courseId AND created_at > now() - interval '7 days')
            """,
            new { courseId }
        );
        var badges = await conn.QueryAsync<(string Name, int Count)>(
            """
            SELECT b.name, count(*)::int FROM student_badges sb JOIN badges b ON b.id = sb.badge_id
            JOIN enrollments e ON e.student_id = sb.student_id AND e.course_id = @courseId AND e.status = 'ACTIVE'
            GROUP BY b.name ORDER BY 2 DESC LIMIT 5
            """,
            new { courseId }
        );
        return Ok(
            new
            {
                activeThisWeek = r.Active,
                averageStreak = r.AvgStreak,
                xpThisWeek = r.Xp,
                topBadges = badges.Select(b => new { name = b.Name, count = b.Count }),
            }
        );
    }

    [HttpGet("admin/engagement/overview")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> AdminOverview()
    {
        await using var conn = await db.OpenConnectionAsync();
        var r = await conn.QuerySingleAsync<(int Active, int Xp, int Badges)>(
            """
            SELECT (SELECT count(DISTINCT student_id)::int FROM learning_days WHERE day > (now() AT TIME ZONE 'Asia/Colombo')::date - 7),
                   (SELECT COALESCE(sum(points), 0)::int FROM point_transactions WHERE created_at > now() - interval '7 days'),
                   (SELECT count(*)::int FROM student_badges WHERE earned_at > now() - interval '7 days')
            """
        );
        var buckets = await conn.QueryAsync<(string Label, int Count)>(
            """
            SELECT b.label, count(s.student_id)::int FROM (VALUES ('0 days', 0, 0), ('1-2 days', 1, 2), ('3-6 days', 3, 6), ('7+ days', 7, 100000)) b(label, lo, hi)
            LEFT JOIN (SELECT u.id AS student_id, COALESCE(st.current_streak, 0) AS cs FROM users u LEFT JOIN streaks st ON st.student_id = u.id
                       WHERE u.role = 'student' AND u.status = 'ACTIVE') s ON s.cs BETWEEN b.lo AND b.hi
            GROUP BY b.label, b.lo ORDER BY b.lo
            """
        );
        var badges = await conn.QueryAsync<(string Name, int Count)>(
            "SELECT b.name, count(sb.student_id)::int FROM badges b LEFT JOIN student_badges sb ON sb.badge_id = b.id GROUP BY b.name ORDER BY 2 DESC LIMIT 6"
        );
        return Ok(
            new
            {
                activeLearnersWeek = r.Active,
                xpAwardedWeek = r.Xp,
                badgesAwardedWeek = r.Badges,
                streakBuckets = buckets.Select(b => new { label = b.Label, count = b.Count }),
                topBadges = badges.Select(b => new { name = b.Name, count = b.Count }),
            }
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
            SELECT 'RESULTS_AT_LEAST_80', count(*)::int FROM v_exam_results WHERE student_id = @me AND percentage >= 80
            """,
            new { me }
        );
        return rows.ToDictionary(r => r.Type, r => r.Count);
    }
}
