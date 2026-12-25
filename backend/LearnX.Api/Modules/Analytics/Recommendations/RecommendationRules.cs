namespace LearnX.Api.Modules.Analytics;

/// <summary>Decides what to recommend for a topic and how important it is.</summary>
public static class RecommendationRules
{
    /// <summary>HIGH: weak and (an exam on it within 7 days, or mistakes in the latest result). MEDIUM: weak or needs improvement. LOW: otherwise.</summary>
    public static string Priority(string status, bool examWithin7Days, bool mistakesInLatest) =>
        status == "WEAK" && (examWithin7Days || mistakesInLatest) ? "HIGH"
        : status is "WEAK" or "NEEDS_IMPROVEMENT" ? "MEDIUM"
        : "LOW";

    /// <summary>Advice the student closed (done or "not now") comes back only after a newer result on that topic.</summary>
    public static bool ShouldSuggest(DateTime? closedAt, DateTime? lastAssessedAt) =>
        closedAt is null || lastAssessedAt > closedAt;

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
}
