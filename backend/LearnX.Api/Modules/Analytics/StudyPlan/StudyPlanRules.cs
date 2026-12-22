namespace LearnX.Api.Modules.Analytics;

/// <summary>Decides what a student studies on each day of a study plan. Only rules: no database and no AI.</summary>
public static class StudyPlanRules
{
    /// <summary>
    /// One or two tasks for every day. Weak topics come up more often, every 7th day is light,
    /// the day before the exam is a mock exam, and the plan stops on the exam day.
    /// </summary>
    public static List<PlanItem> BuildPlan(
        IReadOnlyList<PlanTopic> topics, DateOnly start, int days, int minutesPerDay, int courseId,
        DateOnly? examDate
    )
    {
        var items = new List<PlanItem>();
        if (topics.Count == 0)
            return items;
        var order = TopicOrder(topics);
        var next = 0;
        for (var day = 0; day < days; day++)
        {
            var date = start.AddDays(day);
            if (examDate is { } exam && date == exam.AddDays(-1))
            {
                items.Add(StudyPlanTasks.MockExam(date, minutesPerDay));
                continue;
            }
            if (examDate is { } examDay && date >= examDay)
                break;
            var topic = order[next++ % order.Count];
            if ((day + 1) % 7 == 0)
                items.Add(StudyPlanTasks.LightDay(date, topic, minutesPerDay));
            else
                items.AddRange(StudyPlanTasks.NormalDay(date, topic, minutesPerDay, courseId));
        }
        return items;
    }

    /// <summary>Takes turns through the topics: WEAK ones appear 3 times, NEEDS_IMPROVEMENT 2 times, others once.</summary>
    private static List<PlanTopic> TopicOrder(IReadOnlyList<PlanTopic> topics)
    {
        var order = new List<PlanTopic>();
        for (var round = 1; round <= 3; round++)
            order.AddRange(topics.Where(t => TimesInPlan(t.Status) >= round));
        return order;
    }

    /// <summary>How often a topic comes back in one rotation.</summary>
    private static int TimesInPlan(string status) =>
        status switch
        {
            "WEAK" => 3,
            "NEEDS_IMPROVEMENT" => 2,
            _ => 1,
        };
}
