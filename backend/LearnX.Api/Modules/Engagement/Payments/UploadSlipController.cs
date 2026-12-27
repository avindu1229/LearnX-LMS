using LearnX.Api.Common.Files;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Engagement;

/// <summary>The student uploads the bank slip of a payment.</summary>
[ApiController]
[Route("api")]
public sealed class UploadSlipController(
    NpgsqlDataSource db, IFileStorage files, PaymentVerifiers verifiers, PaymentReader paymentReader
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
        var p = await conn.QuerySingleOrDefaultAsync<(decimal Amount, string Status, string Reference, string? Channel)?>(
            "SELECT amount, status, reference, slip_channel FROM payments WHERE id = @paymentId AND student_id = @me",
            new { paymentId, me }
        );
        if (p is null)
            return NotFound();
        if (p.Value.Status is not ("AWAITING_SLIP" or "REJECTED") && !(p.Value.Status == "PENDING" && p.Value.Channel == "WHATSAPP"))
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
            "UPDATE payments SET payment_method = @PaymentMethod, payment_date = @date, note = @note WHERE id = @paymentId",
            new
            {
                paymentId,
                form.PaymentMethod,
                date = form.PaymentDate.Date,
                note = TextInput.Clean(form.Note),
            },
            tx
        );
        try
        {
            await SlipSteps.WaitForAdminAsync(conn, tx, paymentId, me, "UPLOAD");
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "You have a newer payment for this month. Use that one.", ErrorCodes.Duplicate);
        }
        await tx.CommitAsync();
        await verifiers.TellAsync(conn, paymentId, $"Slip uploaded for {p.Value.Reference}.");
        return Ok(await paymentReader.PaymentAsync(paymentId, includeStudent: false));
    }
}
