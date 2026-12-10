using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Module 4: admin settings for topic-status thresholds and readiness weights.</summary>
[ApiController]
[Route("api/admin/analytics")]
[Authorize(Roles = Roles.Admin)]
public sealed class AnalyticsAdminController(AnalyticsSettingsReader settings, IActivityLogger activity) : ControllerBase
{
    [HttpGet("settings")]
    public async Task<AnalyticsSettingsResponse> GetSettings() =>
        AnalyticsSettingsResponse.From(await settings.GetAsync());

    [HttpPut("settings")]
    public async Task<IActionResult> UpdateSettings(UpdateAnalyticsSettingsRequest request)
    {
        if (!(request.WeakMax < request.NeedsImprovementMax && request.NeedsImprovementMax < request.GoodMax && request.GoodMax <= 100))
            return this.Error(400, "Thresholds must be in order: weak < needs improvement < good ≤ 100.");

        var w = request.ReadinessWeights;
        if (HasMoreDecimals(w.Topic, 2) || HasMoreDecimals(w.Recent, 2) || HasMoreDecimals(w.Practice, 2))
            return this.Error(400, "Readiness weights can have at most 2 decimal places.");
        if (w.Topic + w.Recent + w.Practice != 1m)
            return this.Error(400, "The topic, recent and practice weights must add up to 1.");
        if (HasMoreDecimals(w.WeakPenalty, 1))
            return this.Error(400, "The weak-topic penalty can have at most 1 decimal place.");

        var me = User.GetUserId();
        var saved = await settings.UpdateAsync(request, me);
        await activity.LogAsync(me, AnalyticsActivity.SettingsChanged,
            $"Analytics thresholds {request.WeakMax}/{request.NeedsImprovementMax}/{request.GoodMax}");
        return Ok(AnalyticsSettingsResponse.From(saved));
    }

    private static bool HasMoreDecimals(decimal value, int places) => decimal.Round(value, places) != value;
}