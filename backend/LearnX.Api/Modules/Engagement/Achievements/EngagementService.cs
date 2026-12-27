using LearnX.Api.Common.Engagement;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Gives XP when a student learns something. Every activity counts only once.</summary>
public sealed class EngagementService(NpgsqlDataSource db, BadgeService badgeService, ILogger<EngagementService> logger)
    : IEngagementService
{
    /// <summary>Saves that a student did something useful, and gives the XP for it.</summary>
    public async Task RecordActivityAsync(
        int studentId, string activity, string sourceType, int sourceId, int? courseId = null
    )
    {
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            var isStudent = await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS (SELECT 1 FROM users WHERE id = @studentId AND role = 'student')",
                new { studentId }
            );
            if (!isStudent)
                return;
            var added = await conn.ExecuteScalarAsync<long?>(
                """
                INSERT INTO point_transactions (student_id, activity, source_type, source_id, course_id, points,
                    description)
                VALUES (@studentId, @activity, @sourceType, @sourceId, @courseId, @points, @description)
                ON CONFLICT (student_id, activity, source_type, source_id) DO NOTHING RETURNING id
                """,
                new
                {
                    studentId,
                    activity,
                    sourceType,
                    sourceId,
                    courseId,
                    points = EngagementRules.Points(activity),
                    description = EngagementRules.Describe(activity),
                }
            );
            if (added is null)
                return; // already counted

            await UpdateStreakAsync(conn, studentId);
            await badgeService.CheckBadgesAsync(conn, studentId);
        }
        catch (Exception ex)
        {
            // Engagement must never break the action that triggered it (submitting an exam, finishing a lesson...).
            logger.LogWarning(ex, "Engagement update failed for {Activity}", activity);
        }
    }

    /// <summary>Marks today as a learning day and makes the streak longer (or starts it again).</summary>
    private static async Task UpdateStreakAsync(NpgsqlConnection conn, int studentId)
    {
        await conn.ExecuteAsync(
            $"""
            INSERT INTO learning_days (student_id, day) VALUES (@studentId, {LearningToday.Today})
            ON CONFLICT (student_id, day) DO UPDATE SET activities = learning_days.activities + 1
            """,
            new { studentId }
        );
        var s = await conn.QuerySingleOrDefaultAsync<(int Current, int Longest, DateOnly? Last)?>(
            """
            SELECT current_streak, longest_streak, last_activity_date FROM streaks WHERE student_id = @studentId
            """,
            new { studentId }
        );
        var today = await conn.ExecuteScalarAsync<DateOnly>($"SELECT {LearningToday.Today}");
        var (current, longest) = EngagementRules.NextStreak(s?.Current ?? 0, s?.Longest ?? 0, s?.Last, today);
        await conn.ExecuteAsync(
            """
            INSERT INTO streaks (student_id, current_streak, longest_streak, last_activity_date)
            VALUES (@studentId, @current, @longest, @today)
            ON CONFLICT (student_id) DO UPDATE
            SET current_streak = @current, longest_streak = @longest, last_activity_date = @today
            """,
            new
            {
                studentId,
                current,
                longest,
                today = today.ToDateTime(TimeOnly.MinValue),
            }
        );
    }
}
