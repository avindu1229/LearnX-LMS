namespace LearnX.Api.Common.Ai;

/// <summary>Saves every AI request, and counts today's requests for the daily limit.</summary>
public sealed class AiUsageLog(NpgsqlDataSource db, ILogger<AiService> logger)
{
    /// <summary>Counts today's successful requests of one user.</summary>
    public async Task<int> CountTodayAsync(int userId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int>(
            """
            SELECT count(*) FROM ai_usage
            WHERE user_id = @userId AND success
              AND created_at >= (date_trunc('day', now() AT TIME ZONE @tz) AT TIME ZONE @tz)
            """,
            new { userId, tz = AiOptions.TimeZone }
        );
    }

    /// <summary>Saves one row about this request: who, which feature, and if it worked.</summary>
    public async Task LogAsync(
        int userId, AiFeature feature, string? model, bool success, bool usedFallback, int? inputTokens,
        int? outputTokens
    )
    {
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(
                """
                INSERT INTO ai_usage (user_id, feature, model, success, used_fallback, input_tokens,
                    output_tokens)
                VALUES (@userId, @feature, @model, @success, @usedFallback, @inputTokens, @outputTokens)
                """,
                new { userId, feature = feature.ToDb(), model, success, usedFallback, inputTokens, outputTokens }
            );
        }
        catch (Exception e)
        {
            logger.LogWarning(e, "Could not write ai_usage"); // a log failure must not break the answer
        }
    }
}
