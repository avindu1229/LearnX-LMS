namespace LearnX.Api.Modules.Analytics.Rules;

public static class TopicStatus
{
    public const string Weak = "WEAK";
    public const string NeedsImprovement = "NEEDS_IMPROVEMENT";
    public const string Good = "GOOD";
    public const string Strong = "STRONG";
}

/// <summary>
/// Topic status from a topic percentage (pure rule, no database).
/// ≤ weakMax WEAK, ≤ needsImprovementMax NEEDS_IMPROVEMENT, ≤ goodMax GOOD, else STRONG.
/// Defaults 49 / 69 / 84 come from analytics_settings.
/// </summary>
public static class TopicStatusRules
{
    public static string Classify(decimal percentage, int weakMax, int needsImprovementMax, int goodMax)
    {
        if (percentage <= weakMax) return TopicStatus.Weak;
        if (percentage <= needsImprovementMax) return TopicStatus.NeedsImprovement;
        if (percentage <= goodMax) return TopicStatus.Good;
        return TopicStatus.Strong;
    }

    public static string Classify(decimal percentage, AnalyticsSettings settings) =>
        Classify(percentage, settings.WeakMax, settings.NeedsImprovementMax, settings.GoodMax);
}