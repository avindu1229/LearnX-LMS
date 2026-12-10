using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Analytics;

/// <summary>One row of analytics_settings.</summary>
public sealed class AnalyticsSettings
{
    public int WeakMax { get; init; }
    public int NeedsImprovementMax { get; init; }
    public int GoodMax { get; init; }
    public decimal WTopic { get; init; }
    public decimal WRecent { get; init; }
    public decimal WPractice { get; init; }
    public decimal WeakPenalty { get; init; }
    public DateTime UpdatedAt { get; init; }
}

// ---------- Settings (contract §9: GET/PUT /admin/analytics/settings) ----------

public sealed record ReadinessWeights(
    [Range(0, 1)] decimal Topic,
    [Range(0, 1)] decimal Recent,
    [Range(0, 1)] decimal Practice,
    [Range(0, 50)] decimal WeakPenalty);

public sealed record UpdateAnalyticsSettingsRequest(
    [Range(1, 98)] int WeakMax,
    [Range(2, 99)] int NeedsImprovementMax,
    [Range(3, 100)] int GoodMax,
    [Required] ReadinessWeights ReadinessWeights);

public sealed record AnalyticsSettingsResponse(
    int WeakMax, int NeedsImprovementMax, int GoodMax, ReadinessWeights ReadinessWeights, DateTime UpdatedAt)
{
    public static AnalyticsSettingsResponse From(AnalyticsSettings s) =>
        new(s.WeakMax, s.NeedsImprovementMax, s.GoodMax,
            new ReadinessWeights(s.WTopic, s.WRecent, s.WPractice, s.WeakPenalty), s.UpdatedAt);
}

/// <summary>Account Activity event names used by M4.</summary>
public static class AnalyticsActivity
{
    public const string SettingsChanged = "ANALYTICS_SETTINGS_CHANGED";
}