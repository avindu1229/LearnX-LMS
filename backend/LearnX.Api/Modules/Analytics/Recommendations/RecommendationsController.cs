using LearnX.Api.Common.Engagement;

namespace LearnX.Api.Modules.Analytics;

/// <summary>What to study next: the list, and "done" or "not now".</summary>
[ApiController]
[Route("api/me")]
[Authorize(Roles = Roles.Student)]
public sealed class RecommendationsController(
    RecommendationSync recommendationSync, RecommendationReader recommendationReader,
    NpgsqlDataSource db, IEngagementService engagement
) : ControllerBase
{
    /// <summary>What I should study next.</summary>
    [HttpGet("recommendations")]
    public async Task<IActionResult> Recommendations([FromQuery] int? courseId, [FromQuery] string? status)
    {
        var me = User.GetUserId();
        await recommendationSync.SyncRecommendationsAsync(me);
        return Ok(
            await recommendationReader.LoadAsync(me, courseId, string.IsNullOrWhiteSpace(status) ? "NEW" : status, null)
        );
    }

    /// <summary>Marks a recommendation as done or hidden.</summary>
    [HttpPost("recommendations/{id:int}/status")]
    public async Task<IActionResult> RecommendationStatus(int id, RecStatusInput input)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var row = await conn.QuerySingleOrDefaultAsync<(int CourseId, string Status)?>(
            "SELECT course_id, status FROM recommendations WHERE id = @id AND student_id = @me",
            new { id, me }
        );
        if (row is null)
            return NotFound();
        if (row.Value.Status != "NEW")
            return this.Error(409, "This recommendation is already closed.", ErrorCodes.InvalidState);
        await conn.ExecuteAsync(
            "UPDATE recommendations SET status = @Status, done_at = now() WHERE id = @id",
            new { id, input.Status }
        );
        if (input.Status == "DONE")
            await engagement.RecordActivityAsync(
                me, LearningActivity.RecommendationDone, "RECOMMENDATION", id, row.Value.CourseId
            );
        return Ok((await recommendationReader.LoadAsync(me, null, null, id)).Single());
    }
}
