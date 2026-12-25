namespace LearnX.Api.Common.Ai;

/// <summary>
/// AI settings from .env (read once at start-up). Change limits in .env, not here:
///   AI_PROVIDER=gemini|mock, GEMINI_API_KEY, GEMINI_MODEL, GEMINI_FALLBACK_MODEL,
///   AI_DAILY_LIMIT_STUDENT (30), AI_DAILY_LIMIT_LECTURER (60), AI_TIMEOUT_SECONDS (30)
/// </summary>
public sealed class AiOptions
{
    /// <summary>Used when GEMINI_MODEL is empty. Model names change often: check ai.google.dev/gemini-api/docs/rate-limits.</summary>
    public const string DefaultModel = "gemini-3.5-flash-lite";

    /// <summary>Used when .env does not name a second model.</summary>
    public const string DefaultFallbackModel = "gemini-3.1-flash-lite";

    /// <summary>The day for the daily limit starts at midnight Sri Lanka time.</summary>
    public const string TimeZone = "Asia/Colombo";

    public string Provider { get; init; } = "mock";
    public string ApiKey { get; init; } = "";
    public string Model { get; init; } = DefaultModel;
    public string? FallbackModel { get; init; } = DefaultFallbackModel;
    public int DailyLimitStudent { get; init; } = 30;
    public int DailyLimitLecturer { get; init; } = 60;
    public int TimeoutSeconds { get; init; } = 30;

    /// <summary>True when there is no API key, or when the mock was chosen in .env.</summary>
    public bool UseMock => Provider == "mock" || ApiKey.Length == 0;

    /// <summary>Reads the AI values from .env.</summary>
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
