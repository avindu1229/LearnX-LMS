using LearnX.Api.Common.Files;

namespace LearnX.Api.Modules.Engagement;

/// <summary>The student's payments, and downloading a slip.</summary>
[ApiController]
[Route("api")]
public sealed class MyPaymentsController(
    NpgsqlDataSource db, PaymentReader paymentReader, IFileStorage files, PaymentVerifiers verifiers
) : ControllerBase
{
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
        return await IsMineAsync(conn, id) ? Ok(await paymentReader.PaymentAsync(id, false)) : NotFound();
    }

    /// <summary>What happened with one of my payments.</summary>
    [HttpGet("me/payments/{id:int}/history")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> MyPaymentHistory(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await IsMineAsync(conn, id) ? Ok(await PaymentHistoryReader.HistoryAsync(conn, id)) : NotFound();
    }

    /// <summary>Opens the bank slip. Only its owner and the people who check the payment may see it.</summary>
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
        if (row is null || !await MayOpenSlipAsync(conn, paymentId, row.Value.StudentId))
            return NotFound();
        var opened = await files.OpenAsync(row.Value.FileId);
        return opened is null ? NotFound() : this.FileResult(opened.Value.Content, opened.Value.Info);
    }

    /// <summary>True when the payment belongs to the signed-in student.</summary>
    private Task<bool> IsMineAsync(NpgsqlConnection conn, int id) =>
        conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM payments WHERE id = @id AND student_id = @me)",
            new { id, me = User.GetUserId() }
        );

    /// <summary>The owner, an admin, or the lecturer who may check this payment.</summary>
    private async Task<bool> MayOpenSlipAsync(NpgsqlConnection conn, int paymentId, int studentId) =>
        User.GetRole() switch
        {
            Roles.Admin => true,
            Roles.Lecturer => await verifiers.MayVerifyAsync(conn, paymentId, User.GetUserId()),
            _ => studentId == User.GetUserId(),
        };
}
