namespace LearnX.Api.Modules.Dashboard;

/// <summary>Collects everything on the lecturer home page.</summary>
public sealed class LecturerDashboard(NpgsqlDataSource db, LecturerTodayList todayList)
{
    /// <summary>All cards of one lecturer in one answer.</summary>
    public async Task<object> LoadAsync(int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        var numbers = await LecturerNumbers.LoadAsync(conn, me);
        var written = numbers.ToMark + numbers.Marked;
        return new
        {
            kpis = new
            {
                courses = numbers.Courses, activeStudents = numbers.Students,
                newStudentsWeek = numbers.NewStudents, answersToMark = numbers.ToMark,
                resultsToRelease = numbers.ToRelease, classAverage = numbers.Average,
            },
            hero = new
            {
                markedPercent = written == 0 ? 100 : (int)Math.Round(100.0 * numbers.Marked / written),
                examsToday = numbers.ExamsToday,
                draftQuestions = numbers.DraftQuestions,
            },
            today = await todayList.LoadAsync(me),
            activity = await ClassActivityAsync(conn, me),
        };
    }

    /// <summary>What students did in this lecturer's courses, per day, for the last 16 weeks.</summary>
    private static async Task<object> ClassActivityAsync(NpgsqlConnection conn, int me)
    {
        var weekStart = await conn.ExecuteScalarAsync<DateOnly>($"SELECT {SriLankaTime.WeekStart}");
        var days = (
            await conn.QueryAsync<(DateOnly Day, int Count)>(
                $"""
                SELECT (pt.created_at AT TIME ZONE 'Asia/Colombo')::date, count(*)::int
                FROM point_transactions pt
                JOIN courses c ON c.id = pt.course_id AND c.lecturer_id = @me
                WHERE pt.created_at > ({SriLankaTime.WeekStart} - 105)::timestamp AT TIME ZONE 'Asia/Colombo'
                GROUP BY 1
                """,
                new { me }
            )
        ).ToDictionary(d => d.Day, d => d.Count);
        var activeWeek = await conn.ExecuteScalarAsync<int>(
            $"""
            SELECT count(DISTINCT pt.student_id)::int FROM point_transactions pt
            JOIN courses c ON c.id = pt.course_id AND c.lecturer_id = @me
            WHERE (pt.created_at AT TIME ZONE 'Asia/Colombo')::date >= {SriLankaTime.WeekStart}
            """,
            new { me }
        );
        return new
        {
            weeks = LearningCalendar.Heatmap(days, weekStart),
            total = days.Values.Sum(),
            activeStudentsWeek = activeWeek,
        };
    }
}
