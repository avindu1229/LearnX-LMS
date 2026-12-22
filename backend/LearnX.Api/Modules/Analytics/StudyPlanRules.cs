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
                items.Add(MockExam(date, minutesPerDay));
                continue;
            }
            if (examDate is { } examDay && date >= examDay)
                break;
            var topic = order[next++ % order.Count];
            if ((day + 1) % 7 == 0)
                items.Add(LightDay(date, topic, minutesPerDay));
            else
                items.AddRange(NormalDay(date, topic, minutesPerDay, courseId));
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

    /// <summary>The day before the exam: a full practice exam.</summary>
    private static PlanItem MockExam(DateOnly date, int minutes) =>
        new(
            date,
            null,
            "Mock exam: answer past questions under time, then check your mistakes",
            "MOCK_EXAM",
            minutes,
            "HIGH",
            "/practice"
        );

    /// <summary>Every 7th day: at most 20 minutes of flashcards.</summary>
    private static PlanItem LightDay(DateOnly date, PlanTopic topic, int minutes) =>
        new(
            date,
            topic.TopicId,
            $"Light day: review flashcards for {topic.TopicName}",
            "FLASHCARDS",
            Math.Min(20, minutes),
            "LOW",
            "/flashcards"
        );

    /// <summary>A normal day: revise or practise one topic. With 40 minutes or more, half of the time is practice.</summary>
    private static IEnumerable<PlanItem> NormalDay(DateOnly date, PlanTopic topic, int minutes, int courseId)
    {
        var priority =
            topic.Status == "WEAK" ? "HIGH"
            : topic.Status == "NEEDS_IMPROVEMENT" ? "MEDIUM"
            : "LOW";
        var practiceLink = $"/practice?course={courseId}&topic={topic.TopicId}";
        var first = minutes >= 40 ? minutes / 2 : minutes;

        if (topic.Status is "WEAK" or "NEEDS_IMPROVEMENT")
        {
            var task = $"Revise {topic.TopicName}: read the notes and ask the AI tutor what is unclear";
            yield return new(date, topic.TopicId, task, "REVISE", first, priority, $"/courses/{courseId}");
        }
        else
            yield return new(
                date, topic.TopicId, $"Practise {topic.TopicName} questions", "PRACTICE", first,
                priority, practiceLink
            );

        if (minutes < 40)
            yield break;
        var level = topic.Status == "WEAK" ? "easy" : "medium";
        var practice = $"Practise {topic.TopicName}: 5 {level} questions, then flashcards";
        yield return new(date, topic.TopicId, practice, "PRACTICE", minutes - first, priority, practiceLink);
    }
}
