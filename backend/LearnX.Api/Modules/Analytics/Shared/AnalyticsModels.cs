namespace LearnX.Api.Modules.Analytics;

// Data that the analytics rules work with.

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

/// <summary>How well a student knows one topic.</summary>
public sealed record TopicPerformance(
    int TopicId, string TopicName, int CourseId, string CourseTitle, int QuestionsAttempted,
    int QuestionsCorrect, decimal Percentage, string Status, decimal? Change, DateTime? LastAssessedAt
);

/// <summary>A topic for the study plan.</summary>
public sealed record PlanTopic(int TopicId, string TopicName, string Status, decimal? Percentage);

/// <summary>One task of the study plan.</summary>
public sealed record PlanItem(
    DateOnly Date, int? TopicId, string Activity, string ActivityType, int DurationMinutes,
    string Priority, string? Link
);
