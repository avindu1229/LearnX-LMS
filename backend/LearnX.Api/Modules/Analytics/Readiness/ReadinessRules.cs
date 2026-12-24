namespace LearnX.Api.Modules.Analytics;

/// <summary>The exam readiness score: topics + recent exams + practice, minus points for weak topics.</summary>
public static class ReadinessRules
{
    /// <summary>
    /// Readiness = wTopic × exam-topic performance + wRecent × last 3 results + wPractice × practice accuracy − penalty × weak exam topics,
    /// clamped to 0–100. Missing parts are left out and the weights of the rest are scaled up.
    /// </summary>
    public static (decimal Readiness, string Level) Readiness(
        decimal? topic, decimal? recent, decimal? practice, int weakTopics, AnalyticsSettings s
    )
    {
        var parts = new List<(decimal Value, decimal Weight)>();
        if (topic is { } t)
            parts.Add((t, s.WTopic));
        if (recent is { } r)
            parts.Add((r, s.WRecent));
        if (practice is { } p)
            parts.Add((p, s.WPractice));
        var weight = parts.Sum(x => x.Weight);
        var score = weight == 0 ? 0 : parts.Sum(x => x.Value * x.Weight) / weight;
        score = Math.Clamp(Math.Round(score - s.WeakPenalty * weakTopics, 1), 0, 100);
        return (
            score,
            score < 50 ? "NOT_READY"
            : score < 75 ? "ALMOST_READY"
            : "READY"
        );
    }
}
