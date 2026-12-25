using LearnX.Api.Modules.Engagement;

namespace LearnX.Api.Modules.Dashboard;

/// <summary>Collects everything on the student home page.</summary>
public sealed class StudentDashboard(NpgsqlDataSource db, StudentWeek week, StudentTodayList todayList)
{
    /// <summary>All cards of one student in one answer.</summary>
    public async Task<object> LoadAsync(int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        var today = await conn.ExecuteScalarAsync<DateOnly>($"SELECT {SriLankaTime.Today}");
        var weekStart = await conn.ExecuteScalarAsync<DateOnly>($"SELECT {SriLankaTime.WeekStart}");
        var days = await LearningDaysAsync(conn, me);
        var (current, longest) = await StreakAsync(conn, me, today);

        return new
        {
            level = await LevelAsync(conn, me),
            streak = new { current, longest },
            week = LearningCalendar.ThisWeek(days, weekStart, today),
            kpis = await week.KpisAsync(me, LearningCalendar.LastSevenDays(days, today)),
            weeklyGoal = await week.GoalAsync(me),
            today = await todayList.LoadAsync(me),
            heatmap = new
            {
                weeks = LearningCalendar.Heatmap(days, weekStart),
                total = days.Values.Sum(),
                longestStreak = longest,
            },
        };
    }

    /// <summary>All XP points added together, and the level they give.</summary>
    private static async Task<object> LevelAsync(NpgsqlConnection conn, int me)
    {
        var xp = await conn.ExecuteScalarAsync<int>(
            "SELECT COALESCE(sum(points), 0)::int FROM point_transactions WHERE student_id = @me",
            new { me }
        );
        var (level, current, target) = EngagementRules.Level(xp);
        return new { level, xp, current, target };
    }

    /// <summary>The streak only counts if the student learned today or yesterday. Otherwise it is broken (0).</summary>
    private static async Task<(int Current, int Longest)> StreakAsync(NpgsqlConnection conn, int me, DateOnly today)
    {
        var streak = await conn.QuerySingleOrDefaultAsync<(int Current, int Longest, DateOnly? Last)>(
            "SELECT current_streak, longest_streak, last_activity_date FROM streaks WHERE student_id = @me",
            new { me }
        );
        var stillGoing = streak.Last is { } last && last >= today.AddDays(-1);
        return (stillGoing ? streak.Current : 0, streak.Longest);
    }

    /// <summary>How many learning activities the student did on each day of the last 16 weeks.</summary>
    private static async Task<Dictionary<DateOnly, int>> LearningDaysAsync(NpgsqlConnection conn, int me)
    {
        return (
            await conn.QueryAsync<(DateOnly Day, int Activities)>(
                $"SELECT day, activities FROM learning_days WHERE student_id = @me AND day >= {SriLankaTime.WeekStart} - 105",
                new { me }
            )
        ).ToDictionary(d => d.Day, d => d.Activities);
    }
}
