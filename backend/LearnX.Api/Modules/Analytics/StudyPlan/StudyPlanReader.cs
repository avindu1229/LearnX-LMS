namespace LearnX.Api.Modules.Analytics;

/// <summary>Reads a study plan with its tasks.</summary>
public static class StudyPlanReader
{
    /// <summary>The student's current plan with all tasks.</summary>
    public static async Task<object> LoadPlanAsync(NpgsqlConnection conn, int planId)
    {
        var p = await conn.QuerySingleAsync(
            """
            SELECT p.id, p.course_id, c.title AS course_title, p.exam_id, p.start_date, p.end_date,
                p.minutes_per_day, p.status, p.summary, p.ai_worded
            FROM study_plans p LEFT JOIN courses c ON c.id = p.course_id WHERE p.id = @planId
            """,
            new { planId }
        );
        var items = await conn.QueryAsync(
            """
            SELECT i.id, i.item_date, i.topic_id, t.name AS topic_name, i.activity, i.activity_type,
                i.duration_minutes, i.priority, i.status, i.link
            FROM study_plan_items i LEFT JOIN course_topics t ON t.id = i.topic_id WHERE i.plan_id = @planId
            ORDER BY i.item_date, i.id
            """,
            new { planId }
        );
        return new
        {
            id = (int)p.id,
            courseId = (int?)p.course_id,
            courseTitle = (string?)p.course_title,
            examId = (int?)p.exam_id,
            startDate = (DateOnly)p.start_date,
            endDate = (DateOnly)p.end_date,
            minutesPerDay = (int)p.minutes_per_day,
            status = (string)p.status,
            summary = (string)p.summary,
            aiWorded = (bool)p.ai_worded,
            items = items.Select(i => new
            {
                id = (int)i.id,
                date = (DateOnly)i.item_date,
                topicId = (int?)i.topic_id,
                topicName = (string?)i.topic_name,
                activity = (string)i.activity,
                activityType = (string)i.activity_type,
                durationMinutes = (int)i.duration_minutes,
                priority = (string)i.priority,
                status = (string)i.status,
                link = (string?)i.link,
            }),
        };
    }
}
