namespace LearnX.Api.Modules.Engagement;

/// <summary>All payments for the admin, those waiting for checking first.</summary>
[ApiController]
[Route("api")]
public sealed class AdminPaymentsController(NpgsqlDataSource db, PaymentReader paymentReader) : ControllerBase
{
    /// <summary>GET all payments, with filters.</summary>
    [HttpGet("admin/payments")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> AdminPayments(
        [FromQuery] string? status,
        [FromQuery] string? search,
        [FromQuery] PageQuery paging
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        var counts = await conn.QuerySingleAsync<(int Pending, int ApprovedToday, int Rejected, int Awaiting)>(
            """
            SELECT count(*) FILTER (WHERE status = 'PENDING')::int,
                count(*) FILTER (WHERE status = 'APPROVED' AND verified_at::date = now()::date)::int,
                count(*) FILTER (WHERE status = 'REJECTED')::int,
                count(*) FILTER (WHERE status = 'AWAITING_SLIP')::int FROM payments
            """
        );
        const string where = """
             WHERE (@status::text IS NULL OR p.status = @status)
               AND (@search::text IS NULL OR p.reference ILIKE '%' || @search || '%'
                   OR u.full_name ILIKE '%' || @search || '%' OR sp.student_number ILIKE '%' || @search || '%')
            """;
        var args = new
        {
            status = string.IsNullOrWhiteSpace(status) ? null : status,
            search = TextInput.Clean(search),
            paging.Limit,
            paging.Offset,
        };
        const string from =
            " FROM payments p JOIN users u ON u.id = p.student_id LEFT JOIN student_profiles sp ON sp.user_id = u.id";
        var total = await conn.ExecuteScalarAsync<int>("SELECT count(*)::int" + from + where, args);
        var ids = await conn.QueryAsync<int>(
            "SELECT p.id"
                + from
                + where
                + " ORDER BY CASE WHEN p.status = 'PENDING' THEN 0 ELSE 1 END, CASE WHEN p.status = 'PENDING' THEN p.submitted_at END ASC, p.created_at DESC LIMIT @Limit OFFSET @Offset",
            args
        );
        var items = new List<object>();
        foreach (var id in ids)
            items.Add((await paymentReader.PaymentAsync(id, true))!);
        return Ok(
            new
            {
                counts = new
                {
                    pending = counts.Pending, approvedToday = counts.ApprovedToday,
                    rejected = counts.Rejected, awaitingSlip = counts.Awaiting,
                },
                page = paging.ToResult(items, total),
            }
        );
    }

    /// <summary>One payment with its courses and slip.</summary>
    [HttpGet("admin/payments/{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> AdminPayment(int id)
    {
        var payment = await paymentReader.PaymentAsync(id, true);
        if (payment is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var history = await conn.QueryAsync<(string Action, string By, DateTime At, string? Reason)>(
            """
            SELECT h.action, u.full_name, h.at, h.reason FROM payment_history h
            JOIN users u ON u.id = h.by_user WHERE h.payment_id = @id ORDER BY h.at
            """,
            new { id }
        );
        return Ok(
            new
            {
                payment,
                history = history.Select(h => new { action = h.Action, by = h.By, at = h.At, reason = h.Reason }),
            }
        );
    }
}
