namespace LearnX.Api.Modules.Engagement;

/// <summary>Payments for the lecturer's own courses. Works only with PAYMENT_LECTURER_VERIFY=true.</summary>
[ApiController]
[Route("api/lecturer/payments")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class LecturerPaymentsController(
    NpgsqlDataSource db, PaymentReader paymentReader, PaymentVerifiers verifiers
) : ControllerBase
{
    /// <summary>GET /api/lecturer/payments/enabled: tells the website if it should show the payments.</summary>
    [HttpGet("enabled")]
    public IActionResult Enabled() => Ok(new { enabled = verifiers.LecturersMayVerify });

    /// <summary>The payments where every course is mine. Those waiting for a check come first.</summary>
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string? status, [FromQuery] PageQuery paging)
    {
        if (!verifiers.LecturersMayVerify)
            return Forbid();
        await using var conn = await db.OpenConnectionAsync();
        var args = new
        {
            lecturerId = User.GetUserId(), status = TextInput.Clean(status), paging.Limit, paging.Offset,
        };
        const string mine = $" FROM payments p WHERE {PaymentVerifiers.AllCoursesMineSql}";
        const string where = mine + " AND (@status::text IS NULL OR p.status = @status)";
        var pending = await conn.ExecuteScalarAsync<int>(
            "SELECT count(*)::int" + mine + " AND p.status = 'PENDING'", args
        );
        var total = await conn.ExecuteScalarAsync<int>("SELECT count(*)::int" + where, args);
        var ids = await conn.QueryAsync<int>(
            "SELECT p.id" + where + """
             ORDER BY (p.status = 'PENDING') DESC, CASE WHEN p.status = 'PENDING' THEN p.submitted_at END,
                p.created_at DESC LIMIT @Limit OFFSET @Offset
            """,
            args
        );
        var items = new List<object>();
        foreach (var id in ids)
            items.Add((await paymentReader.PaymentAsync(id, includeStudent: true))!);
        return Ok(new { counts = new { pending }, page = paging.ToResult(items, total) });
    }

    /// <summary>One payment with its slips and history.</summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        if (!await verifiers.MayVerifyAsync(conn, id, User.GetUserId()))
            return Forbid();
        return Ok(
            new
            {
                payment = await paymentReader.PaymentAsync(id, includeStudent: true),
                history = await PaymentHistoryReader.HistoryAsync(conn, id),
            }
        );
    }
}
