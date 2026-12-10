using Dapper;
using Npgsql;

namespace LearnX.Api.Modules.Analytics;

/// <summary>
/// Reads analytics_settings, cached for 1 minute. The cache is replaced when an admin saves new settings.
/// Registered as a singleton so every request shares the cache.
/// </summary>
public sealed class AnalyticsSettingsReader(NpgsqlDataSource db)
{
    private static readonly TimeSpan CacheFor = TimeSpan.FromMinutes(1);
    private const string Columns =
        "weak_max, needs_improvement_max, good_max, w_topic, w_recent, w_practice, weak_penalty, updated_at";

    private readonly object gate = new();
    private AnalyticsSettings? cached;
    private DateTime cachedAt;

    public async Task<AnalyticsSettings> GetAsync()
    {
        lock (gate)
        {
            if (cached is not null && DateTime.UtcNow - cachedAt < CacheFor) return cached;
        }

        await using var conn = await db.OpenConnectionAsync();
        var settings = await conn.QuerySingleAsync<AnalyticsSettings>(
            $"SELECT {Columns} FROM analytics_settings WHERE id = 1");
        Remember(settings);
        return settings;
    }

    public async Task<AnalyticsSettings> UpdateAsync(UpdateAnalyticsSettingsRequest r, int adminId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var settings = await conn.QuerySingleAsync<AnalyticsSettings>($"""
            UPDATE analytics_settings
            SET weak_max = @WeakMax, needs_improvement_max = @NeedsImprovementMax, good_max = @GoodMax,
                w_topic = @topic, w_recent = @recent, w_practice = @practice, weak_penalty = @weakPenalty,
                updated_by = @adminId, updated_at = now()
            WHERE id = 1
            RETURNING {Columns}
            """, new
        {
            r.WeakMax, r.NeedsImprovementMax, r.GoodMax,
            topic = r.ReadinessWeights.Topic, recent = r.ReadinessWeights.Recent,
            practice = r.ReadinessWeights.Practice, weakPenalty = r.ReadinessWeights.WeakPenalty,
            adminId,
        });
        Remember(settings);
        return settings;
    }

    private void Remember(AnalyticsSettings settings)
    {
        lock (gate)
        {
            cached = settings;
            cachedAt = DateTime.UtcNow;
        }
    }
}