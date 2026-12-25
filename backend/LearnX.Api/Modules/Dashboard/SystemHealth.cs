namespace LearnX.Api.Modules.Dashboard;

/// <summary>The "System health" card: database, sessions, AI and email. It never shows a password or key.</summary>
public sealed class SystemHealth(NpgsqlDataSource db, IConfiguration config)
{
    /// <summary>When the server started. Used to show "running for ... hours".</summary>
    private static readonly DateTime StartedAt = DateTime.UtcNow;

    /// <summary>Reads today's AI numbers and checks which services are set up.</summary>
    public async Task<object> LoadAsync(int databaseMs, int activeSessions)
    {
        await using var conn = await db.OpenConnectionAsync();
        var ai = await conn.QuerySingleAsync<(int Calls, int Failures)>(
            """
            SELECT count(*) FILTER (WHERE success)::int, count(*) FILTER (WHERE NOT success)::int
            FROM ai_usage WHERE created_at >= date_trunc('day',
                now() AT TIME ZONE 'Asia/Colombo') AT TIME ZONE 'Asia/Colombo'
            """
        );
        return new
        {
            database = "OK",
            databaseLatencyMs = databaseMs,
            activeSessions,
            uptimeHours = (int)(DateTime.UtcNow - StartedAt).TotalHours,
            aiConfigured = !string.IsNullOrWhiteSpace(config["GEMINI_API_KEY"]),
            aiCallsToday = ai.Calls,
            aiFailuresToday = ai.Failures,
            emailConfigured = !string.IsNullOrWhiteSpace(config["SMTP_HOST"]),
        };
    }
}
