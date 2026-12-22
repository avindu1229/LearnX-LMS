using LearnX.Api.Common.Files;
using LearnX.Api.Common.Notifications;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Engagement;

/// <summary>The student uploads the bank slip of a payment.</summary>
[ApiController]
[Route("api")]
public sealed class UploadSlipController(
    NpgsqlDataSource db, IFileStorage files, INotificationService notifications,
    PaymentReader paymentReader
) : ControllerBase
{
    /// <summary>Upload the bank slip. Amount must match; date not in the future. Works again after a rejection.</summary>
    [HttpPost("payments/{paymentId:int}/slip")]
    [Authorize(Roles = Roles.Student)]
    [EnableRateLimiting("upload")]
    public async Task<IActionResult> UploadSlip(int paymentId, [FromForm] SlipForm form)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var p = await conn.QuerySingleOrDefaultAsync<(decimal Amount, string Status, string Reference)?>(
            "SELECT amount, status, reference FROM payments WHERE id = @paymentId AND student_id = @me",
            new { paymentId, me }
        );
        if (p is null)
            return NotFound();
        if (p.Value.Status is not ("AWAITING_SLIP" or "REJECTED"))
            return this.Error(409, "A slip was already sent for this payment.", ErrorCodes.InvalidState);
        if (form.Amount != p.Value.Amount)
            return this.Error(400, $"The amount must be exactly LKR {p.Value.Amount:N2}.");
        if (form.PaymentDate.Date > DateTime.UtcNow.AddHours(6).Date)
            return this.Error(400, "The payment date cannot be in the future.");
        var file = await files.SaveAsync(form.File, FileCategory.PaymentSlip, me); // checks type, signature and size (413/415)

        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            "INSERT INTO payment_slips (payment_id, file_id) VALUES (@paymentId, @Id)",
            new { paymentId, file.Id },
            tx
        );
        await conn.ExecuteAsync(
            """
            UPDATE payments SET status = 'PENDING', payment_method = @PaymentMethod, payment_date = @date,
                note = @note, submitted_at = now(), rejection_reason = NULL, verified_at = NULL,
                verified_by = NULL
            WHERE id = @paymentId
            """,
            new
            {
                paymentId,
                form.PaymentMethod,
                date = form.PaymentDate.Date,
                note = TextInput.Clean(form.Note),
            },
            tx
        );
        await conn.ExecuteAsync(
            """
            UPDATE course_registrations SET status = 'PAYMENT_SUBMITTED', updated_at = now()
            WHERE payment_id = @paymentId AND status IN ('PENDING_PAYMENT', 'REJECTED')
            """,
            new { paymentId },
            tx
        );
        await conn.ExecuteAsync(
            """
            INSERT INTO payment_history (payment_id, action, by_user) VALUES (@paymentId, 'SLIP_UPLOADED', @me)
            """,
            new { paymentId, me },
            tx
        );
        await tx.CommitAsync();
        var admins = await conn.QueryAsync<int>("SELECT id FROM users WHERE role = 'admin' AND status = 'ACTIVE'");
        await notifications.NotifyManyAsync(
            admins,
            new NotificationRequest(
                "PAYMENT", "Payment slip to check", $"Slip uploaded for {p.Value.Reference}.",
                "/admin/payments", "PAYMENT", paymentId
            )
        );
        return Ok(await paymentReader.PaymentAsync(paymentId, includeStudent: false));
    }
}
