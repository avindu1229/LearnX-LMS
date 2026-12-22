namespace LearnX.Api.Modules.Analytics;

/// <summary>Saves a new study plan with its tasks.</summary>
public static class StudyPlanSaver
{
    /// <summary>Archives the old plan and saves the new one with its daily items, in one transaction.</summary>
    public static async Task<int> SavePlanAsync(
        NpgsqlConnection conn, int me, int courseId, StudyPlanInput input, DateOnly start,
        string summary, List<PlanItem> items
    )
    {
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            "UPDATE study_plans SET status = 'ARCHIVED' WHERE student_id = @me AND status = 'ACTIVE'",
            new { me },
            tx
        );
        var lastDay = items.Count > 0 ? items.Max(i => i.Date) : start;
        var planId = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO study_plans (student_id, course_id, exam_id, start_date, end_date, minutes_per_day,
                summary)
            VALUES (@me, @courseId, @ExamId, @start, @end, @MinutesPerDay, @summary) RETURNING id
            """,
            new
            {
                me,
                courseId,
                input.ExamId,
                start = Day(start),
                end = Day(lastDay),
                input.MinutesPerDay,
                summary,
            },
            tx
        );
        foreach (var i in items)
            await conn.ExecuteAsync(
                """
                INSERT INTO study_plan_items
                       (plan_id, item_date, topic_id, activity, activity_type, duration_minutes, priority, link)
                VALUES (@planId, @Date, @TopicId, @Activity, @ActivityType, @DurationMinutes, @Priority, @Link)
                """,
                new
                {
                    planId,
                    Date = Day(i.Date),
                    i.TopicId,
                    i.Activity,
                    i.ActivityType,
                    i.DurationMinutes,
                    i.Priority,
                    i.Link,
                },
                tx
            );
        await tx.CommitAsync();
        return planId;
    }

    /// <summary>The database wants a date with a time, so we add 00:00.</summary>
    private static DateTime Day(DateOnly d) => d.ToDateTime(TimeOnly.MinValue);
}
