using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Engagement;

/// <summary>XP ranking inside one course. It shows short names only, never marks or emails.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class LeaderboardController(CourseAccess access, NpgsqlDataSource db) : ControllerBase
{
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
                JOIN enrollments e ON e.student_id = p.student_id AND e.course_id = p.course_id
                  AND e.status = 'ACTIVE'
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
}
