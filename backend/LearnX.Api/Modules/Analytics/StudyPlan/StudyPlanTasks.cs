namespace LearnX.Api.Modules.Analytics;

/// <summary>Writes the tasks for one day of a study plan: a mock exam, a light day or a normal day.</summary>
public static class StudyPlanTasks
{
    /// <summary>The day before the exam: a full practice exam.</summary>
    public static PlanItem MockExam(DateOnly date, int minutes) =>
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
    public static PlanItem LightDay(DateOnly date, PlanTopic topic, int minutes) =>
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
    public static IEnumerable<PlanItem> NormalDay(DateOnly date, PlanTopic topic, int minutes, int courseId)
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
