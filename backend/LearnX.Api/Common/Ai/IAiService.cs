namespace LearnX.Api.Common.Ai;

/// <summary>The one AI connection (Gemini or the mock). Modules do NOT use this directly: use IAiService.</summary>
public interface IAiProvider
{
    string Name { get; }
    Task<AiResult> GenerateAsync(AiRequest request, CancellationToken ct = default);
}

/// <summary>
/// What every module uses to call the AI (owner: team lead / M2). It adds the safety rules,
/// checks the user's daily limit, stops slow calls, and logs usage (never the prompt text).
///
///     var result = await ai.RunAsync(User.GetUserId(), User.GetRole(),
///         new AiRequest(AiFeature.Summary, Prompts.Summary, "Summarise for a Grade 10 student.", referenceText));
///
/// Throws AiLimitReachedException (→ 429) or AiUnavailableException (→ 503); AiExceptionFilter turns them into errors.
/// Put [EnableRateLimiting("ai")] on every endpoint that calls it.
/// </summary>
public interface IAiService
{
    Task<AiResult> RunAsync(int userId, string role, AiRequest request, CancellationToken ct = default);
    Task<AiUsage> GetUsageAsync(int userId, string role);

    /// <summary>"gemini" or "mock" (for the admin AI status panel).</summary>
    string ProviderName { get; }
}
