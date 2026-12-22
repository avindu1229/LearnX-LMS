namespace LearnX.Api.Modules.Analytics;

/// <summary>Admin: change the limits for WEAK, GOOD and so on, and calculate everything again.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class AnalyticsSettingsController(
    AnalyticsService analyticsService, NpgsqlDataSource db, RecommendationSync recommendationSync
) : ControllerBase
{
    /// <summary>The current analytics settings.</summary>
    [HttpGet("admin/analytics/settings")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> GetSettings() => Ok(ToDto(await analyticsService.SettingsAsync()));

    /// <summary>Saves new analytics settings.</summary>
    [HttpPut("admin/analytics/settings")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> PutSettings(SettingsInput input)
    {
        var w = input.ReadinessWeights;
        if (!(input.WeakMax < input.NeedsImprovementMax && input.NeedsImprovementMax < input.GoodMax))
            return this.Error(400, "Bands must go up: weak < needs improvement < good.");
        if (w.Topic + w.Recent + w.Practice != 1)
            return this.Error(400, "The three readiness weights must add up to 1.");
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE analytics_settings SET weak_max = @WeakMax, needs_improvement_max = @NeedsImprovementMax,
                good_max = @GoodMax, w_topic = @Topic, w_recent = @Recent, w_practice = @Practice,
                weak_penalty = @WeakPenalty, updated_by = @me, updated_at = now()
            WHERE id = 1
            """,
            new
            {
                input.WeakMax, input.NeedsImprovementMax, input.GoodMax, w.Topic, w.Recent, w.Practice,
                w.WeakPenalty, me = User.GetUserId(),
            }
        );
        return Ok(ToDto(await analyticsService.SettingsAsync()));
    }

    /// <summary>Rebuilds every student's recommendations (after seeding or a settings change).</summary>
    [HttpPost("admin/analytics/recalculate")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Recalculate()
    {
        await using var conn = await db.OpenConnectionAsync();
        var ids = (
            await conn.QueryAsync<int>("SELECT DISTINCT student_id FROM enrollments WHERE status = 'ACTIVE'")
        ).ToList();
        foreach (var id in ids)
            await recommendationSync.SyncRecommendationsAsync(id);
        return Ok(new { students = ids.Count });
    }

    /// <summary>The version that goes to the browser.</summary>
    private static object ToDto(AnalyticsSettings s) =>
        new
        {
            s.WeakMax,
            s.NeedsImprovementMax,
            s.GoodMax,
            readinessWeights = new
            {
                topic = s.WTopic, recent = s.WRecent, practice = s.WPractice,
                weakPenalty = s.WeakPenalty,
            },
        };
}
