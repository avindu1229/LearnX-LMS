namespace LearnX.Api.Modules.Engagement;

/// <summary>The student sends the slip to the admin on WhatsApp. LearnX only remembers that it was sent.</summary>
[ApiController]
[Route("api")]
public sealed class WhatsAppSlipController(NpgsqlDataSource db, PaymentReader paymentReader, PaymentVerifiers verifiers)
    : ControllerBase
{
    /// <summary>POST /api/payments/{id}/slip-on-whatsapp: the payment now waits for the admin.</summary>
    [HttpPost("payments/{paymentId:int}/slip-on-whatsapp")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Sent(int paymentId)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var p = await conn.QuerySingleOrDefaultAsync<(string Status, string Reference)?>(
            "SELECT status, reference FROM payments WHERE id = @paymentId AND student_id = @me FOR UPDATE",
            new { paymentId, me },
            tx
        );
        if (p is null)
            return NotFound();
        // A second click changes nothing. So the student can open WhatsApp again.
        if (p.Value.Status == "PENDING")
            return Ok(await paymentReader.PaymentAsync(paymentId, includeStudent: false));
        if (p.Value.Status is not ("AWAITING_SLIP" or "REJECTED"))
            return this.Error(409, "This payment is already approved or cancelled.", ErrorCodes.InvalidState);
        try
        {
            await SlipSteps.WaitForAdminAsync(conn, tx, paymentId, me, "WHATSAPP");
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "You have a newer payment for this month. Use that one.", ErrorCodes.Duplicate);
        }
        await tx.CommitAsync();
        await verifiers.TellAsync(conn, paymentId, $"Slip for {p.Value.Reference} was sent on WhatsApp.");
        return Ok(await paymentReader.PaymentAsync(paymentId, includeStudent: false));
    }
}
