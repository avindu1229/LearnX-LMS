using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Engagement;

/// <summary>The admin approves a payment. The student gets the paid months at the same moment.</summary>
[ApiController]
[Route("api")]
public sealed class ApprovePaymentController(
    NpgsqlDataSource db, PaidMonths paidMonths, IActivityLogger activity,
    INotificationService notifications, PaymentReader paymentReader
) : ControllerBase
{
    /// <summary>One transaction: payment APPROVED, registrations ACTIVE and the paid months open (M2's IMonthAccessService).</summary>
    [HttpPost("admin/payments/{id:int}/approve")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Approve(int id)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var p = await conn.QuerySingleOrDefaultAsync<(int StudentId, string Status, string Reference)?>(
            "SELECT student_id, status, reference FROM payments WHERE id = @id FOR UPDATE",
            new { id },
            tx
        );
        if (p is null)
            return NotFound();
        // AWAITING_SLIP is fine too: the slip can be on WhatsApp, and the student did not press the button in LearnX.
        if (p.Value.Status is not ("PENDING" or "AWAITING_SLIP"))
            return this.Error(409, "Only a payment waiting for checking can be approved.", ErrorCodes.InvalidState);
        await conn.ExecuteAsync(
            "UPDATE payments SET status = 'APPROVED', verified_at = now(), verified_by = @me WHERE id = @id",
            new { id, me },
            tx
        );
        if (await paidMonths.OpenAsync(conn, tx, id, p.Value.StudentId) == 0)
            return this.Error(409, "The student cancelled this registration.", ErrorCodes.InvalidState);
        await conn.ExecuteAsync(
            "INSERT INTO payment_history (payment_id, action, by_user) VALUES (@id, 'APPROVED', @me)",
            new { id, me },
            tx
        );
        await tx.CommitAsync();
        await activity.LogAsync(p.Value.StudentId, "PAYMENT_APPROVED", $"Payment {p.Value.Reference} approved", me);
        await notifications.NotifyAsync(
            p.Value.StudentId,
            new NotificationRequest(
                "PAYMENT",
                "Payment approved",
                $"Payment {p.Value.Reference} was approved. Your paid months are open now.",
                "/courses",
                "PAYMENT",
                id,
                Email: true
            )
        );
        return Ok(await paymentReader.PaymentAsync(id, true));
    }
}
