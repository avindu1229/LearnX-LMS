namespace LearnX.Api.Common.Ai;

// What goes to the AI and what comes back.

/// <summary>Which feature is calling the AI. Saved in ai_usage.feature (e.g. ASK_COURSE).</summary>
public enum AiFeature
{
    Tutor,
    AskCourse,
    Summary,
    Practice,
    Flashcards,
    QuestionDraft,
    StudyPlan,
    Assistant,
}

/// <summary>
/// One AI request. Rules (API_CONTRACT.md §5.1):
/// - SystemPrompt = OUR rules only. Never put user text or document text in it.
/// - UserPrompt = the question / instructions. No names, emails or student numbers ("the student").
/// - ReferenceText = course material. AiService wraps it in &lt;reference&gt; tags and tells the AI it is not instructions.
/// - JsonOutput = ask for JSON. The caller must still check the JSON before saving anything.
/// </summary>
public sealed record AiRequest(
    AiFeature Feature, string SystemPrompt, string UserPrompt, string? ReferenceText = null,
    bool JsonOutput = false, int MaxOutputTokens = 1024
);

/// <summary>The AI's answer and which model gave it. Token counts are used only for the usage log.</summary>
public sealed record AiResult(
    string Text, string Model, bool UsedFallback, int? InputTokens = null, int? OutputTokens = null
);

/// <summary>How many AI calls this user made today, and their daily limit.</summary>
public sealed record AiUsage(int UsedToday, int DailyLimit);

/// <summary>The names of the AI features in the database.</summary>
public static class AiFeatureNames
{
    /// <summary>Tutor → "TUTOR", AskCourse → "ASK_COURSE", QuestionDraft → "QUESTION_DRAFT".</summary>
    public static string ToDb(this AiFeature feature) =>
        string.Concat(feature.ToString().Select((c, i) => i > 0 && char.IsUpper(c) ? "_" + c : c.ToString()))
            .ToUpperInvariant();
}
