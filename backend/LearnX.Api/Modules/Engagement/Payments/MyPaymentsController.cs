using LearnX.Api.Common.Files;

namespace LearnX.Api.Modules.Engagement;

/// <summary>The student's payments, and downloading a slip.</summary>
[ApiController]
[Route("api")]
public sealed class MyPaymentsController(
    BankDetails bankDetails, NpgsqlDataSource db, PaymentReader paymentReader, IFileStorage files
) : ControllerBase
{
    /// <summary>The bank account that students pay into.</summary>
    [HttpGet("payments/bank-details")]
    [Authorize]
    public IActionResult BankDetails() => Ok(bankDetails.Bank());

    /// <summary>All my payments.</summary>
    [HttpGet("me/payments")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> MyPayments([FromQuery] string? status)
    {
        await using var conn = await db.OpenConnectionAsync();
        var ids = await conn.QueryAsync<int>(
            """
            SELECT id FROM payments WHERE student_id = @me AND (@status::text IS NULL OR status = @status)
            ORDER BY created_at DESC
            """,
            new { me = User.GetUserId(), status }
        );
        var list = new List<object>();
        foreach (var id in ids)
            list.Add((await paymentReader.PaymentAsync(id, false))!);
        return Ok(list);
    }

    /// <summary>One of my payments.</summary>
    [HttpGet("me/payments/{id:int}")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> MyPayment(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        var mine = await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM payments WHERE id = @id AND student_id = @me)",
            new { id, me = User.GetUserId() }
        );
        return mine ? Ok(await paymentReader.PaymentAsync(id, false)) : NotFound();
    }

    /// <summary>Opens the bank slip. Only its owner and admins may see it.</summary>
    [HttpGet("payments/{paymentId:int}/slips/{slipId:int}/download")]
    [Authorize]
    public async Task<IActionResult> DownloadSlip(int paymentId, int slipId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var row = await conn.QuerySingleOrDefaultAsync<(int FileId, int StudentId)?>(
            """
            SELECT s.file_id, p.student_id FROM payment_slips s JOIN payments p ON p.id = s.payment_id
            WHERE s.id = @slipId AND p.id = @paymentId
            """,
            new { slipId, paymentId }
        );
        if (row is null || !(User.GetRole() == Roles.Admin || row.Value.StudentId == User.GetUserId()))
            return NotFound();
        var opened = await files.OpenAsync(row.Value.FileId);
        return opened is null ? NotFound() : this.FileResult(opened.Value.Content, opened.Value.Info);
    }
}
