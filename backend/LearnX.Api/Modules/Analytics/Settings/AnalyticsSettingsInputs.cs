using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Analytics;

// What an admin can change in the analytics settings.

public sealed record ReadinessWeights(
    [Range(0, 1)] decimal Topic,
    [Range(0, 1)] decimal Recent,
    [Range(0, 1)] decimal Practice,
    [Range(0, 50)] decimal WeakPenalty
);

/// <summary>The limits for weak and good topics, and the readiness weights.</summary>
public sealed record SettingsInput(
    [Range(1, 98)] int WeakMax,
    [Range(2, 98)] int NeedsImprovementMax,
    [Range(3, 99)] int GoodMax,
    [Required] ReadinessWeights ReadinessWeights
);
