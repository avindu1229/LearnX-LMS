using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Engagement;

/// <summary>An admin (or the lecturer, when allowed) approves a payment. The student gets the paid months at the same moment.</summary>
[ApiController]
[Route("api")]
public sealed class ApprovePaymentController(
    NpgsqlDataSource db, PaidMonths paidMonths, IActivityLogger activity,
    INotificationService notifications, PaymentReader paymentReader, PaymentVerifiers verifiers
) : ControllerBase
{
    /// <summary>The same for a lecturer: only for their own courses, and only when it is switched on.</summary>
    [HttpPost("lecturer/payments/{id:int}/approve")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> ApproveAsLecturer(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await verifiers.MayVerifyAsync(conn, id, User.GetUserId()) ? await Approve(id) : Forbid();
    }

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
                $"/student/payments/{id}",
                "PAYMENT",
                id,
                Email: true
            )
        );
        return Ok(await paymentReader.PaymentAsync(id, true));
    }
}
