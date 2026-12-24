namespace LearnX.Api.Modules.Analytics;

/// <summary>Finds which topics the plan needs, and writes its short summary.</summary>
public sealed class StudyPlanTopics(AnalyticsService analyticsService)
{
    /// <summary>All topics of the course, lowest score first. A topic that was never tested still gets study time.</summary>
    public async Task<List<PlanTopic>> TopicsToStudyAsync(NpgsqlConnection conn, int me, int courseId)
    {
        var scores = (await analyticsService.TopicsAsync(me, courseId)).ToDictionary(t => t.TopicId);
        var topics = await conn.QueryAsync<(int Id, string Name)>(
            "SELECT id, name FROM course_topics WHERE course_id = @courseId ORDER BY order_no",
            new { courseId }
        );
        return topics
            .Select(t =>
                scores.TryGetValue(t.Id, out var score)
                    ? new PlanTopic(t.Id, t.Name, score.Status, score.Percentage)
                    : new PlanTopic(t.Id, t.Name, "NEEDS_IMPROVEMENT", null)
            )
            .OrderBy(t => t.Percentage ?? 60)
            .ToList();
    }

    /// <summary>One sentence that tells the student what the plan is about.</summary>
    public static string SummaryFor(StudyPlanInput input, string? examTitle, List<PlanTopic> topics)
    {
        var title = examTitle is null ? $"{input.Days}-day plan" : $"Plan for \"{examTitle}\"";
        var weak = topics.Where(t => t.Status == "WEAK").Select(t => t.TopicName).ToList();
        var focus =
            weak.Count > 0
                ? $"Most time goes to your weak topics: {string.Join(", ", weak.Take(3))}."
                : "It rotates through every topic, starting with your lowest.";
        return $"{title}, {input.MinutesPerDay} minutes a day. {focus}";
    }
}
