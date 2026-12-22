namespace LearnX.Api.Modules.Analytics;

/// <summary>Admin-editable bands and readiness weights (table analytics_settings).</summary>
public sealed record AnalyticsSettings(
    int WeakMax, int NeedsImprovementMax, int GoodMax, decimal WTopic, decimal WRecent,
    decimal WPractice, decimal WeakPenalty
)
{
    public static readonly AnalyticsSettings Default = new(49, 69, 84, 0.5m, 0.3m, 0.2m, 5m);
}

/// <summary>One question a student answered in a RELEASED exam (a row of M3's v_question_outcomes).</summary>
public sealed class Outcome
{
    public int TopicId { get; init; }
    public string TopicName { get; init; } = "";
    public int CourseId { get; init; }
    public string CourseTitle { get; init; } = "";
    public int QuestionId { get; init; }
    public int ExamId { get; init; }
    public string Difficulty { get; init; } = "";
    public string QuestionType { get; init; } = "";
    public decimal MaxMarks { get; init; }
    public decimal MarksAwarded { get; init; }
    public bool IsCorrect { get; init; }
    public DateTime ReleasedAt { get; init; }
}

public sealed record TopicPerformance(
    int TopicId, string TopicName, int CourseId, string CourseTitle, int QuestionsAttempted,
    int QuestionsCorrect, decimal Percentage, string Status, decimal? Change, DateTime? LastAssessedAt
);

public sealed record PlanTopic(int TopicId, string TopicName, string Status, decimal? Percentage);

public sealed record PlanItem(
    DateOnly Date, int? TopicId, string Activity, string ActivityType, int DurationMinutes,
    string Priority, string? Link
);

/// <summary>
/// Pure Module 4 rules (no database), unit-tested in LearnX.Tests. Topic percentages are learning indicators, not official marks.
/// </summary>
public static class AnalyticsRules
{
    public static string Status(decimal pct, AnalyticsSettings s) =>
        pct <= s.WeakMax ? "WEAK"
        : pct <= s.NeedsImprovementMax ? "NEEDS_IMPROVEMENT"
        : pct <= s.GoodMax ? "GOOD"
        : "STRONG";

    /// <summary>Marks-weighted percentage per topic, weakest first. Change = now vs before the most recent exam on that topic.</summary>
    public static List<TopicPerformance> Topics(IEnumerable<Outcome> outcomes, AnalyticsSettings s) =>
        outcomes
            .GroupBy(o => o.TopicId)
            .Select(g =>
            {
                var first = g.First();
                var pct = Pct(g);
                var last = g.Max(o => o.ReleasedAt);
                var before = g.Where(o => o.ReleasedAt < last).ToList();
                decimal? change = before.Count > 0 ? Math.Round(pct - Pct(before), 1) : null;
                return new TopicPerformance(
                    g.Key,
                    first.TopicName,
                    first.CourseId,
                    first.CourseTitle,
                    g.Count(),
                    g.Count(o => o.IsCorrect),
                    pct,
                    Status(pct, s),
                    change,
                    last
                );
            })
            .OrderBy(t => t.Percentage)
            .ThenBy(t => t.TopicName)
            .ToList();

    public static decimal Pct(IEnumerable<Outcome> o)
    {
        var max = o.Sum(x => x.MaxMarks);
        return max <= 0 ? 0 : Math.Round(100m * o.Sum(x => x.MarksAwarded) / max, 1);
    }

    /// <summary>Compares the average of the last two results with the two before: ±5 points or more is a trend.</summary>
    public static (string Trend, decimal? Change) Trend(IReadOnlyList<decimal> percentagesOldestFirst)
    {
        var p = percentagesOldestFirst;
        if (p.Count < 2)
            return ("NOT_ENOUGH_DATA", null);
        var recent = p.Skip(Math.Max(0, p.Count - 2)).Average();
        var earlier = p.Take(p.Count - 2).TakeLast(2).DefaultIfEmpty(p[0]).Average();
        if (p.Count == 2)
        {
            recent = p[1];
            earlier = p[0];
        }
        var change = Math.Round(recent - earlier, 1);
        return (
            change >= 5 ? "IMPROVING"
            : change <= -5 ? "DECLINING"
            : "STABLE",
            change
        );
    }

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

    /// <summary>HIGH: weak and (an exam on it within 7 days, or mistakes in the latest result). MEDIUM: weak or needs improvement. LOW: otherwise.</summary>
    public static string Priority(string status, bool examWithin7Days, bool mistakesInLatest) =>
        status == "WEAK" && (examWithin7Days || mistakesInLatest) ? "HIGH"
        : status is "WEAK" or "NEEDS_IMPROVEMENT" ? "MEDIUM"
        : "LOW";

    /// <summary>What to recommend for a topic status (type, reason).</summary>
    public static List<(string Type, string Reason)> RecommendationsFor(TopicPerformance t) =>
        t.Status switch
        {
            "WEAK" =>
            [
                ("REVISE", $"You scored {t.Percentage}% on {t.TopicName}. Re-read the notes first."),
                ("PRACTICE_EASY", $"Build confidence on {t.TopicName} with easy practice questions."),
            ],
            "NEEDS_IMPROVEMENT" =>
            [
                (
                    "PRACTICE_MEDIUM",
                    $"{t.TopicName} is at {t.Percentage}%. Medium practice questions will push it higher."
                ),
            ],
            "GOOD" => [("FLASHCARDS", $"Keep {t.TopicName} fresh with a quick flashcard review.")],
            _ => [],
        };

    /// <summary>
    /// Builds a study plan: weakest topics get the most sessions. Each day has one or two sessions that fill the minutes,
    /// the day before an exam is a mock exam, and every 7th day is lighter (flashcards only).
    /// </summary>
    public static List<PlanItem> BuildPlan(
        IReadOnlyList<PlanTopic> topics, DateOnly start, int days, int minutesPerDay, int courseId,
        DateOnly? examDate
    )
    {
        var items = new List<PlanItem>();
        if (topics.Count == 0)
            return items;
        // Weighted rotation: WEAK ×3, NEEDS_IMPROVEMENT ×2, others ×1.
        var queue = topics
            .SelectMany(t =>
                Enumerable.Repeat(
                    t,
                    t.Status switch
                    {
                        "WEAK" => 3,
                        "NEEDS_IMPROVEMENT" => 2,
                        _ => 1,
                    }
                )
            )
            .ToList();
        var order = new List<PlanTopic>();
        while (queue.Count > 0)
            foreach (var t in topics)
            {
                var i = queue.FindIndex(x => x.TopicId == t.TopicId);
                if (i >= 0)
                {
                    order.Add(queue[i]);
                    queue.RemoveAt(i);
                }
            }

        var n = 0;
        for (var d = 0; d < days; d++)
        {
            var date = start.AddDays(d);
            if (examDate is { } ex && date == ex.AddDays(-1))
            {
                items.Add(
                    new(
                        date,
                        null,
                        "Mock exam: answer past questions under time, then check your mistakes",
                        "MOCK_EXAM",
                        minutesPerDay,
                        "HIGH",
                        "/practice"
                    )
                );
                continue;
            }
            if (examDate is { } ex2 && date >= ex2)
                break;
            var t = order[n++ % order.Count];
            var priority =
                t.Status == "WEAK" ? "HIGH"
                : t.Status == "NEEDS_IMPROVEMENT" ? "MEDIUM"
                : "LOW";
            if ((d + 1) % 7 == 0)
            {
                items.Add(
                    new(
                        date,
                        t.TopicId,
                        $"Light day: review flashcards for {t.TopicName}",
                        "FLASHCARDS",
                        Math.Min(20, minutesPerDay),
                        "LOW",
                        "/flashcards"
                    )
                );
                continue;
            }
            var first = minutesPerDay >= 40 ? minutesPerDay / 2 : minutesPerDay;
            var revise = t.Status is "WEAK" or "NEEDS_IMPROVEMENT";
            items.Add(
                new(
                    date,
                    t.TopicId,
                    revise
                        ? $"Revise {t.TopicName}: read the notes and ask the AI tutor what is unclear"
                        : $"Practise {t.TopicName} questions",
                    revise ? "REVISE" : "PRACTICE",
                    first,
                    priority,
                    revise ? $"/courses/{courseId}" : $"/practice?course={courseId}&topic={t.TopicId}"
                )
            );
            if (minutesPerDay >= 40)
                items.Add(
                    new(
                        date,
                        t.TopicId,
                        $"Practise {t.TopicName}: 5 {(t.Status == "WEAK" ? "easy" : "medium")} questions, then flashcards",
                        "PRACTICE",
                        minutesPerDay - first,
                        priority,
                        $"/practice?course={courseId}&topic={t.TopicId}"
                    )
                );
        }
        return items;
    }
}
