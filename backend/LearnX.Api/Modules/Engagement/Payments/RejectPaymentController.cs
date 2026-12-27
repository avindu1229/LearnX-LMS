using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Engagement;

/// <summary>An admin (or the lecturer, when allowed) rejects a payment and writes the reason.</summary>
[ApiController]
[Route("api")]
public sealed class RejectPaymentController(
    NpgsqlDataSource db, IActivityLogger activity, INotificationService notifications,
    PaymentReader paymentReader, PaymentVerifiers verifiers
) : ControllerBase
{
    /// <summary>The same for a lecturer: only for their own courses, and only when it is switched on.</summary>
    [HttpPost("lecturer/payments/{id:int}/reject")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> RejectAsLecturer(int id, RejectInput input)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await verifiers.MayVerifyAsync(conn, id, User.GetUserId()) ? await Reject(id, input) : Forbid();
    }

    /// <summary>Rejects a payment and tells the student why.</summary>
    [HttpPost("admin/payments/{id:int}/reject")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Reject(int id, RejectInput input)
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
        if (p.Value.Status != "PENDING")
            return this.Error(409, "Only a payment waiting for checking can be rejected.", ErrorCodes.InvalidState);
        var reason = input.Reason.Trim();
        await conn.ExecuteAsync(
            """
            UPDATE payments SET status = 'REJECTED', verified_at = now(), verified_by = @me,
                rejection_reason = @reason WHERE id = @id
            """,
            new { id, me, reason },
            tx
        );
        await conn.ExecuteAsync(
            """
            UPDATE course_registrations SET status = 'REJECTED', updated_at = now() WHERE payment_id = @id
              AND status = 'PAYMENT_SUBMITTED'
            """,
            new { id },
            tx
        );
        await conn.ExecuteAsync(
            """
            INSERT INTO payment_history (payment_id, action, by_user, reason)
            VALUES (@id, 'REJECTED', @me, @reason)
            """,
            new { id, me, reason },
            tx
        );
        await tx.CommitAsync();
        await activity.LogAsync(p.Value.StudentId, "PAYMENT_REJECTED", $"Payment {p.Value.Reference} rejected", me);
        await notifications.NotifyAsync(
            p.Value.StudentId,
            new NotificationRequest(
                "PAYMENT",
                "Payment not accepted",
                $"Payment {p.Value.Reference}: {reason}. You can upload a new slip.",
                $"/student/payments/{id}",
                "PAYMENT",
                id,
                Email: true
            )
        );
        return Ok(await paymentReader.PaymentAsync(id, true));
    }
}
