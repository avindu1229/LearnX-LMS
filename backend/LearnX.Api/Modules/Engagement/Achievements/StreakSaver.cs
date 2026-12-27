namespace LearnX.Api.Modules.Engagement;

/// <summary>Saves learning days and streaks, and gives the bonus for 7 days in a row.</summary>
public static class StreakSaver
{
    /// <summary>Marks today as a learning day and makes the streak longer (or starts it again).</summary>
    public static async Task UpdateAsync(NpgsqlConnection conn, int studentId)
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
        if (EngagementRules.StreakBonusId(current, today) is { } streakId)
            await GiveBonusAsync(conn, studentId, streakId);
    }

    /// <summary>Extra XP for 7 days in a row, once for every streak.</summary>
    private static Task GiveBonusAsync(NpgsqlConnection conn, int studentId, int streakId) =>
        conn.ExecuteAsync(
            """
            INSERT INTO point_transactions (student_id, activity, source_type, source_id, points, description)
            VALUES (@studentId, 'STREAK_7', 'STREAK', @streakId, @points, '7-day streak bonus')
            ON CONFLICT DO NOTHING
            """,
            new { studentId, streakId, points = EngagementRules.StreakBonus }
        );
}
