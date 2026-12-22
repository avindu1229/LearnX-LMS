using LearnX.Api.Common.Ai;

namespace LearnX.Api.Modules.Courses;

/// <summary>How much AI was used today: for the user, and for the admin.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class AiStatusController(IAiService ai, NpgsqlDataSource db, AiOptions options) : ControllerBase
{
    /// <summary>How many AI requests I have left today.</summary>
    [HttpGet("ai/usage")]
    public async Task<AiUsage> Usage() => await ai.GetUsageAsync(User.GetUserId(), User.GetRole());

    /// <summary>Admin AI panel: provider and model names and today's counts. Never the API key.</summary>
    [HttpGet("admin/ai/status")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Status()
    {
        await using var conn = await db.OpenConnectionAsync();
        var counts = await conn.QuerySingleAsync<(int Calls, int Failures)>(
            """
            SELECT count(*) FILTER (WHERE success)::int, count(*) FILTER (WHERE NOT success)::int
            FROM ai_usage WHERE created_at >= date_trunc('day',
                now() AT TIME ZONE 'Asia/Colombo') AT TIME ZONE 'Asia/Colombo'
            """
        );
        return Ok(
            new
            {
                provider = ai.ProviderName,
                model = options.UseMock ? MockAiProvider.ModelName : options.Model,
                fallbackModel = options.UseMock ? null : options.FallbackModel,
                configured = !options.UseMock,
                callsToday = counts.Calls,
                failuresToday = counts.Failures,
            }
        );
    }
}
