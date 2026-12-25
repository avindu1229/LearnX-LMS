namespace LearnX.Api.Modules.Dashboard;

/// <summary>The number cards and the weekly goal on the student home page.</summary>
public sealed class StudentWeek(NpgsqlDataSource db)
{
    // Weekly goal targets. Change them here.
    public const int GoalLessons = 5;
    public const int GoalPractice = 3;
    public const int GoalFlashcards = 3;
    public const int GoalStudyDays = 5;

    /// <summary>Courses, activities this week and average score, with the small charts under them.</summary>
    public async Task<object> KpisAsync(int me, int[] activitySpark)
    {
        await using var conn = await db.OpenConnectionAsync();
        var kpi = await conn.QuerySingleAsync<(int Courses, int ActivitiesWeek, decimal? Average)>(
            $"""
            SELECT (SELECT count(*)::int FROM enrollments WHERE student_id = @me AND status = 'ACTIVE'),
                   (SELECT COALESCE(sum(activities), 0)::int FROM learning_days WHERE student_id = @me
                       AND day >= {SriLankaTime.WeekStart}),
                   (SELECT round(avg(percentage), 1) FROM v_exam_results WHERE student_id = @me)
            """,
            new { me }
        );
        var scores = (
            await conn.QueryAsync<decimal>(
                """
                SELECT percentage FROM (
                    SELECT percentage, released_at FROM v_exam_results
                    WHERE student_id = @me ORDER BY released_at DESC LIMIT 6) latest
                ORDER BY released_at
                """,
                new { me }
            )
        ).ToArray();
        return new
        {
            courses = kpi.Courses, activitiesThisWeek = kpi.ActivitiesWeek, activitySpark,
            averageScore = kpi.Average, scoreSpark = scores,
        };
    }

    /// <summary>What the student did this week next to the target of each goal.</summary>
    public async Task<object> GoalAsync(int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        var goal = await conn.QuerySingleAsync<(int Lessons, int Practice, int Flashcards, int Days)>(
            $"""
            SELECT count(*) FILTER (WHERE activity = 'LESSON_COMPLETED')::int,
                count(*) FILTER (WHERE activity = 'PRACTICE_COMPLETED')::int,
                count(*) FILTER (WHERE activity = 'FLASHCARDS_REVIEWED')::int,
                (SELECT count(*)::int FROM learning_days WHERE student_id = @me
                AND day >= {SriLankaTime.WeekStart})
            FROM point_transactions WHERE student_id = @me
              AND (created_at AT TIME ZONE 'Asia/Colombo')::date >= {SriLankaTime.WeekStart}
            """,
            new { me }
        );
        return new
        {
            lessons = new { done = goal.Lessons, target = GoalLessons },
            practice = new { done = goal.Practice, target = GoalPractice },
            flashcards = new { done = goal.Flashcards, target = GoalFlashcards },
            studyDays = new { done = goal.Days, target = GoalStudyDays },
        };
    }
}
