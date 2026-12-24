namespace LearnX.Api.Modules.Engagement;

/// <summary>The student's course registrations.</summary>
[ApiController]
[Route("api")]
public sealed class RegistrationsController(NpgsqlDataSource db) : ControllerBase
{
    /// <summary>All my registrations.</summary>
    [HttpGet("me/registrations")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> MyRegistrations([FromQuery] string? status)
    {
        await using var conn = await db.OpenConnectionAsync();
        return Ok(
            await RegistrationReader.RegistrationsAsync(
                conn,
                "r.student_id = @me AND (@status::text IS NULL OR r.status = @status)",
                new { me = User.GetUserId(), status }
            )
        );
    }

    /// <summary>Cancels a registration that is not paid yet.</summary>
    [HttpPost("registrations/{id:int}/cancel")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> CancelRegistration(int id)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var status = await conn.ExecuteScalarAsync<string?>(
            "SELECT status FROM course_registrations WHERE id = @id AND student_id = @me",
            new { id, me }
        );
        if (status is null)
            return NotFound();
        if (status is not ("PENDING_PAYMENT" or "REJECTED"))
            return this.Error(
                409, "Only an unpaid or rejected registration can be cancelled.",
                ErrorCodes.InvalidState
            );
        await conn.ExecuteAsync(
            """
            UPDATE course_registrations SET status = 'CANCELLED', updated_at = now() WHERE id = @id;
            UPDATE payments p SET status = 'CANCELLED'
            WHERE p.id = (SELECT payment_id FROM course_registrations WHERE id = @id) AND NOT EXISTS (
                SELECT 1 FROM course_registrations r WHERE r.payment_id = p.id AND r.status <> 'CANCELLED');
            """,
            new { id }
        );
        return Ok((await RegistrationReader.RegistrationsAsync(conn, "r.id = @id", new { id })).Single());
    }
}
