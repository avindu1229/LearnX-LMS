namespace LearnX.Api.Modules.Assessment;

/// <summary>Notes when the student leaves the exam window and comes back.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Student)]
public sealed class ExamEventsController(AttemptAccess attemptAccess, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>What the browser may report.</summary>
    private static readonly string[] ClientEventTypes = ["VIEW", "FOCUS_LOST", "FOCUS_BACK"];

    /// <summary>The browser may only report VIEW, FOCUS_LOST and FOCUS_BACK; anything else is ignored.</summary>
    [HttpPost("attempts/{attemptId:int}/events")]
    public async Task<IActionResult> Events(int attemptId, EventsInput input)
    {
        var attempt = await attemptAccess.OwnAttemptAsync(attemptId, User);
        if (attempt is null)
            return NotFound();
        if (attempt.Status != "IN_PROGRESS")
            return NoContent();
        var valid = AssessmentStore.QuestionOrder(attempt);
        var rows = input
            .Events.Where(e =>
                ClientEventTypes.Contains(e.Type) && (e.QuestionId is null || valid.Contains(e.QuestionId.Value))
            )
            .Select(e => new { attemptId, type = e.Type, e.QuestionId, at = e.At?.ToUniversalTime() })
            .ToList();
        if (rows.Count > 0)
        {
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(
                """
                INSERT INTO attempt_events (attempt_id, event_type, question_id, client_at)
                VALUES (@attemptId, @type, @QuestionId, @at)
                """,
                rows
            );
        }
        return NoContent();
    }
}
