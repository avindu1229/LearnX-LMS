namespace LearnX.Api.Common.Ai;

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

/// <summary>Daily AI limit used up → 429 ai_limit_reached.</summary>
public sealed class AiLimitReachedException(int limit)
    : Exception($"You have used all {limit} AI requests for today. Please try again tomorrow.");

/// <summary>AI not configured, down, too slow, or gave an unusable answer → 503 ai_unavailable.</summary>
public sealed class AiUnavailableException(
    string message = "The AI assistant is not available right now. Please try again in a few minutes."
) : Exception(message);

/// <summary>Thrown by a provider when the model is busy or out of quota (HTTP 429/503), so the fallback model is tried.</summary>
public sealed class AiProviderBusyException(string model, int status)
    : Exception($"AI model {model} answered {status}.")
{
    public int Status { get; } = status;
}

/// <summary>
/// AI settings from .env (read once at start-up). Change limits in .env, not here:
///   AI_PROVIDER=gemini|mock, GEMINI_API_KEY, GEMINI_MODEL, GEMINI_FALLBACK_MODEL,
///   AI_DAILY_LIMIT_STUDENT (30), AI_DAILY_LIMIT_LECTURER (60), AI_TIMEOUT_SECONDS (30)
/// </summary>
public sealed class AiOptions
{
    /// <summary>Used when GEMINI_MODEL is empty. Model names change often: check ai.google.dev/gemini-api/docs/rate-limits.</summary>
    public const string DefaultModel = "gemini-2.5-flash-lite";
    public const string DefaultFallbackModel = "gemini-2.5-flash";

    /// <summary>The day for the daily limit starts at midnight Sri Lanka time.</summary>
    public const string TimeZone = "Asia/Colombo";

    public string Provider { get; init; } = "mock";
    public string ApiKey { get; init; } = "";
    public string Model { get; init; } = DefaultModel;
    public string? FallbackModel { get; init; } = DefaultFallbackModel;
    public int DailyLimitStudent { get; init; } = 30;
    public int DailyLimitLecturer { get; init; } = 60;
    public int TimeoutSeconds { get; init; } = 30;

    public bool UseMock => Provider == "mock" || ApiKey.Length == 0;

    public static AiOptions FromConfig(IConfiguration config)
    {
        static string? Text(IConfiguration c, string key) => c[key] is { } v && v.Trim().Length > 0 ? v.Trim() : null;
        static int Number(IConfiguration c, string key, int fallback, int min, int max) =>
            int.TryParse(c[key], out var n) ? Math.Clamp(n, min, max) : fallback;

        var apiKey = Text(config, "GEMINI_API_KEY") ?? "";
        return new AiOptions
        {
            Provider = (Text(config, "AI_PROVIDER") ?? (apiKey.Length > 0 ? "gemini" : "mock")).ToLowerInvariant(),
            ApiKey = apiKey,
            Model = Text(config, "GEMINI_MODEL") ?? DefaultModel,
            FallbackModel = Text(config, "GEMINI_FALLBACK_MODEL") ?? DefaultFallbackModel,
            DailyLimitStudent = Number(config, "AI_DAILY_LIMIT_STUDENT", 30, 0, 10_000),
            DailyLimitLecturer = Number(config, "AI_DAILY_LIMIT_LECTURER", 60, 0, 10_000),
            TimeoutSeconds = Number(config, "AI_TIMEOUT_SECONDS", 30, 5, 300),
        };
    }

    /// <summary>Daily limit by role. Admins use the lecturer limit.</summary>
    public int DailyLimitFor(string role) => role == Security.Roles.Student ? DailyLimitStudent : DailyLimitLecturer;
}

public static class AiFeatureNames
{
    /// <summary>Tutor → "TUTOR", AskCourse → "ASK_COURSE", QuestionDraft → "QUESTION_DRAFT".</summary>
    public static string ToDb(this AiFeature feature) =>
        string.Concat(feature.ToString().Select((c, i) => i > 0 && char.IsUpper(c) ? "_" + c : c.ToString()))
            .ToUpperInvariant();
}
