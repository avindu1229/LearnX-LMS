namespace LearnX.Api.Modules.Analytics;

/// <summary>Turns marks into percentages, levels (WEAK to STRONG) and trends. No database.</summary>
public static class AnalyticsRules
{
    /// <summary>Turns a percentage into WEAK, NEEDS_IMPROVEMENT, and so on.</summary>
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

    /// <summary>Marks reached, as a percentage of all marks.</summary>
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
}
