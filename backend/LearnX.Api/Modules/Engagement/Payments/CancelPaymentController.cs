namespace LearnX.Api.Modules.Engagement;

/// <summary>The student changed their mind and cancels the whole order.</summary>
[ApiController]
[Route("api")]
public sealed class CancelPaymentController(NpgsqlDataSource db, PaymentReader paymentReader) : ControllerBase
{
    /// <summary>POST /api/payments/{id}/cancel: only while no slip was sent, or after the admin rejected it.</summary>
    [HttpPost("payments/{paymentId:int}/cancel")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Cancel(int paymentId)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var status = await conn.ExecuteScalarAsync<string?>(
            "SELECT status FROM payments WHERE id = @paymentId AND student_id = @me FOR UPDATE",
            new { paymentId, me },
            tx
        );
        if (status is null)
            return NotFound();
        if (status is not ("AWAITING_SLIP" or "REJECTED"))
            return this.Error(409, "This order cannot be cancelled any more.", ErrorCodes.InvalidState);
        await conn.ExecuteAsync(
            """
            UPDATE course_registrations SET status = 'CANCELLED', updated_at = now() WHERE payment_id = @paymentId;
            UPDATE payments SET status = 'CANCELLED' WHERE id = @paymentId;
            INSERT INTO payment_history (payment_id, action, by_user) VALUES (@paymentId, 'CANCELLED', @me);
            """,
            new { paymentId, me },
            tx
        );
        await tx.CommitAsync();
        return Ok(await paymentReader.PaymentAsync(paymentId, includeStudent: false));
    }
}
