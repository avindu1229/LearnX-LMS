using LearnX.Api.Common.Engagement;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Tick one task of the study plan.</summary>
[ApiController]
[Route("api/me")]
[Authorize(Roles = Roles.Student)]
public sealed class StudyPlanItemController(NpgsqlDataSource db, IEngagementService engagement) : ControllerBase
{
    /// <summary>Marks one plan task as done or skipped.</summary>
    [HttpPut("study-plan/items/{itemId:int}")]
    public async Task<IActionResult> PlanItem(int itemId, PlanItemInput input)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var owner = await conn.QuerySingleOrDefaultAsync<(int PlanId, int? CourseId)?>(
            """
            SELECT p.id, p.course_id FROM study_plan_items i JOIN study_plans p ON p.id = i.plan_id
            WHERE i.id = @itemId AND p.student_id = @me
            """,
            new { itemId, me }
        );
        if (owner is null)
            return NotFound();
        await conn.ExecuteAsync(
            """
            UPDATE study_plan_items SET status = @Status, done_at = CASE WHEN @Status = 'DONE' THEN now() END
            WHERE id = @itemId
            """,
            new { itemId, input.Status }
        );
        if (input.Status == "DONE")
            await engagement.RecordActivityAsync(
                me, LearningActivity.StudyPlanItemDone, "STUDY_PLAN_ITEM", itemId, owner.Value.CourseId
            );
        // All done → the plan is completed.
        await conn.ExecuteAsync(
            """
            UPDATE study_plans SET status = 'COMPLETED' WHERE id = @PlanId AND status = 'ACTIVE'
              AND NOT EXISTS (SELECT 1 FROM study_plan_items WHERE plan_id = @PlanId AND status = 'TODO')
            """,
            new { owner.Value.PlanId }
        );
        return Ok(await StudyPlanReader.LoadPlanAsync(conn, owner.Value.PlanId));
    }
}
