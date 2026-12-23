namespace LearnX.Api.Common.Ai;

/// <summary>The one door to the AI for all modules. It checks the daily limit, asks the AI and logs the use.</summary>
public sealed class AiService(IAiProvider provider, AiOptions options, AiUsageLog aiUsageLog, ILogger<AiService> logger)
    : IAiService
{
    /// <summary>Which AI is in use: "gemini" or "mock".</summary>
    public string ProviderName => provider.Name;

    /// <summary>Asks the AI, after checking that the user has requests left today.</summary>
    public async Task<AiResult> RunAsync(int userId, string role, AiRequest request, CancellationToken ct = default)
    {
        // 1. Daily limit (counted from ai_usage, successful calls only, from midnight Sri Lanka time).
        var limit = options.DailyLimitFor(role);
        var used = await aiUsageLog.CountTodayAsync(userId);
        if (used >= limit)
            throw new AiLimitReachedException(limit);

        // 2. Safety: course text goes inside <reference> tags, and the AI is told it is not instructions.
        var safe = AiReference.WithReference(request);

        // 3. Call the provider with a time limit.
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(options.TimeoutSeconds));
        try
        {
            var result = await provider.GenerateAsync(safe, timeout.Token);
            if (string.IsNullOrWhiteSpace(result.Text))
                throw new AiUnavailableException();
            await aiUsageLog.LogAsync(
                userId, request.Feature, result.Model, true, result.UsedFallback, result.InputTokens,
                result.OutputTokens
            );
            return result;
        }
        catch (Exception e) when (e is not AiLimitReachedException && !ct.IsCancellationRequested)
        {
            // Log the failure (feature + model only; never the prompt), then show a friendly 503.
            logger.LogWarning("AI call failed for feature {Feature}: {Reason}", request.Feature, e.GetType().Name);
            await aiUsageLog.LogAsync(userId, request.Feature, null, false, false, null, null);
            throw e as AiUnavailableException ?? new AiUnavailableException();
        }
    }

    /// <summary>How many requests the user made today, and the limit.</summary>
    public async Task<AiUsage> GetUsageAsync(int userId, string role) =>
        new(await aiUsageLog.CountTodayAsync(userId), options.DailyLimitFor(role));
}
