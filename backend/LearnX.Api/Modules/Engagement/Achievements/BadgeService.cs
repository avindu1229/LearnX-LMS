using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Checks the badge rules and gives new badges.</summary>
public sealed class BadgeService(INotificationService notifications)
{
    /// <summary>Awards every badge whose rule the student now meets (each badge once).</summary>
    public async Task CheckBadgesAsync(NpgsqlConnection conn, int studentId)
    {
        var met = (
            await conn.QueryAsync<string>(
                """
                SELECT b.code FROM badges b
                WHERE NOT EXISTS (SELECT 1 FROM student_badges sb WHERE sb.badge_id = b.id
                    AND sb.student_id = @studentId)
                  AND CASE b.criteria_type
                    WHEN 'ACTIVITY_COUNT' THEN (SELECT count(*) FROM point_transactions
                        WHERE student_id = @studentId) >= b.criteria_value
                    WHEN 'STREAK_DAYS' THEN COALESCE((SELECT longest_streak FROM streaks
                        WHERE student_id = @studentId), 0) >= b.criteria_value
                    WHEN 'ACTIVE_COURSES' THEN (SELECT count(*) FROM enrollments WHERE student_id = @studentId
                        AND status = 'ACTIVE') >= b.criteria_value
                    WHEN 'FLASHCARD_DAYS' THEN (SELECT count(DISTINCT source_id) FROM point_transactions
                        WHERE student_id = @studentId AND activity = 'FLASHCARDS_REVIEWED') >= b.criteria_value
                    WHEN 'RESULTS_AT_LEAST_80' THEN (SELECT count(*) FROM v_exam_results
                        WHERE student_id = @studentId AND percentage >= 80) >= b.criteria_value
                    WHEN 'RESULT_IMPROVED_BY' THEN EXISTS (
                        SELECT 1 FROM (SELECT percentage - lag(percentage) OVER (PARTITION BY course_id
                            ORDER BY released_at) AS up
                                       FROM v_exam_results WHERE student_id = @studentId) x
                                           WHERE x.up >= b.criteria_value)
                    ELSE false END
                """,
                new { studentId }
            )
        ).ToList();
        foreach (var code in met)
        {
            var badge = await conn.QuerySingleAsync<(int Id, string Name)>(
                "SELECT id, name FROM badges WHERE code = @code",
                new { code }
            );
            await GiveBadgeAsync(conn, studentId, code, badge.Id, badge.Name);
        }
    }

    /// <summary>Gives the badge once, adds bonus XP for the 7-day streak, and tells the student.</summary>
    private async Task GiveBadgeAsync(NpgsqlConnection conn, int studentId, string code, int badgeId, string badgeName)
    {
        var inserted = await conn.ExecuteAsync(
            """
            INSERT INTO student_badges (student_id, badge_id) VALUES (@studentId, @badgeId)
            ON CONFLICT DO NOTHING
            """,
            new { studentId, badgeId }
        );
        if (inserted == 0)
            return;
        if (code == "SEVEN_DAY_LEARNER")
            await conn.ExecuteAsync(
                """
                INSERT INTO point_transactions (student_id, activity, source_type, source_id, points,
                    description)
                VALUES (@studentId, 'BADGE_BONUS', 'BADGE', @badgeId, 30, '7-day streak bonus')
                ON CONFLICT DO NOTHING
                """,
                new { studentId, badgeId }
            );
        await notifications.NotifyAsync(
            studentId,
            new NotificationRequest(
                "ACHIEVEMENT",
                "New badge!",
                $"You earned the \"{badgeName}\" badge.",
                "/student/achievements",
                "BADGE",
                badgeId
            )
        );
    }
}
