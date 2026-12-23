namespace LearnX.Api.Modules.Analytics;

/// <summary>Adds up the topic scores of the whole class.</summary>
public sealed class ClassTopicReader(AnalyticsService analyticsService)
{
    /// <summary>How well the whole class knows each topic.</summary>
    public async Task<List<TopicSummary>> TopicSummaryAsync(NpgsqlConnection conn, int courseId)
    {
        var settings = await analyticsService.SettingsAsync();
        var cells = await ClassScores.ScoresAsync(conn, courseId);
        var topics = await conn.QueryAsync<(int Id, string Name)>(
            "SELECT id, name FROM course_topics WHERE course_id = @courseId ORDER BY order_no",
            new { courseId }
        );
        return topics
            .Select(t =>
            {
                var c = cells.Where(x => x.TopicId == t.Id).ToList();
                decimal? pct = c.Count > 0 ? Math.Round(c.Average(x => x.Pct), 1) : null;
                return new TopicSummary(
                    t.Id,
                    t.Name,
                    pct,
                    pct is { } p ? AnalyticsRules.Status(p, settings) : null,
                    c.Count(x => AnalyticsRules.Status(x.Pct, settings) == "WEAK"),
                    c.Count
                );
            })
            .ToList();
    }
}

/// <summary>The class result for one topic.</summary>
public sealed record TopicSummary(
    int TopicId, string TopicName, decimal? ClassPercentage, string? Status, int StudentsWeak,
    int StudentsAssessed
);
