using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Engagement;

/// <summary>How active students are: one course for lecturers, everything for admins.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class EngagementReportController(CourseAccess access, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>For the lecturer: how active the students of a course are.</summary>
    [HttpGet("lecturer/courses/{courseId:int}/engagement")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> CourseEngagement(int courseId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var r = await conn.QuerySingleAsync<(int Active, decimal AvgStreak, int Xp)>(
            """
            SELECT (SELECT count(DISTINCT p.student_id)::int FROM point_transactions p
                WHERE p.course_id = @courseId AND p.created_at > now() - interval '7 days'),
                COALESCE((SELECT round(avg(s.current_streak), 1) FROM streaks s
                JOIN enrollments e ON e.student_id = s.student_id
                             WHERE e.course_id = @courseId AND e.status = 'ACTIVE'), 0),
                   (SELECT COALESCE(sum(points), 0)::int FROM point_transactions WHERE course_id = @courseId
                       AND created_at > now() - interval '7 days')
            """,
            new { courseId }
        );
        var badges = await conn.QueryAsync<(string Name, int Count)>(
            """
            SELECT b.name, count(*)::int FROM student_badges sb JOIN badges b ON b.id = sb.badge_id
            JOIN enrollments e ON e.student_id = sb.student_id AND e.course_id = @courseId
              AND e.status = 'ACTIVE'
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

    /// <summary>For the admin: how active the whole system is.</summary>
    [HttpGet("admin/engagement/overview")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> AdminOverview()
    {
        await using var conn = await db.OpenConnectionAsync();
        var r = await conn.QuerySingleAsync<(int Active, int Xp, int Badges)>(
            """
            SELECT (SELECT count(DISTINCT student_id)::int FROM learning_days
                WHERE day > (now() AT TIME ZONE 'Asia/Colombo')::date - 7),
                (SELECT COALESCE(sum(points), 0)::int FROM point_transactions
                WHERE created_at > now() - interval '7 days'),
                (SELECT count(*)::int FROM student_badges WHERE earned_at > now() - interval '7 days')
            """
        );
        var buckets = await conn.QueryAsync<(string Label, int Count)>(
            """
            SELECT b.label, count(s.student_id)::int
            FROM (VALUES ('0 days', 0, 0), ('1-2 days', 1, 2), ('3-6 days', 3, 6),
                ('7+ days', 7, 100000)) b(label, lo, hi)
            LEFT JOIN (SELECT u.id AS student_id, COALESCE(st.current_streak, 0) AS cs FROM users u
                LEFT JOIN streaks st ON st.student_id = u.id
                       WHERE u.role = 'student' AND u.status = 'ACTIVE') s ON s.cs BETWEEN b.lo AND b.hi
            GROUP BY b.label, b.lo ORDER BY b.lo
            """
        );
        var badges = await conn.QueryAsync<(string Name, int Count)>(
            """
            SELECT b.name, count(sb.student_id)::int FROM badges b
            LEFT JOIN student_badges sb ON sb.badge_id = b.id GROUP BY b.name ORDER BY 2 DESC LIMIT 6
            """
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
}
