namespace LearnX.Api.Modules.Engagement;

/// <summary>"Enrol now" on a course card: one course and one month, without the cart.</summary>
[ApiController]
[Route("api")]
public sealed class EnrolNowController(NpgsqlDataSource db, PaymentReader paymentReader) : ControllerBase
{
    /// <summary>POST /api/registrations/enrol: makes the payment with its reference. The student pays and sends the slip next.</summary>
    [HttpPost("registrations/enrol")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Enrol(CartAdd input)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var item = await MonthForSale.FindAsync(conn, input.PricingId);
        if (item is null)
            return NotFound();
        if (await MonthForSale.HasMonthAsync(conn, me, item))
            return this.Error(409, MonthForSale.HasItText, ErrorCodes.Duplicate);

        var payment = await CheckoutSteps.CreatePaymentAsync(conn, tx, me, item.Price);
        try
        {
            await CheckoutSteps.CreateRegistrationAsync(conn, tx, me, payment.Id, item);
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, MonthForSale.HasItText, ErrorCodes.Duplicate);
        }
        await conn.ExecuteAsync(
            """
            INSERT INTO payment_history (payment_id, action, by_user) VALUES (@Id, 'CREATED', @me);
            DELETE FROM cart_items WHERE student_id = @me AND course_pricing_id = @PricingId;
            """,
            new { payment.Id, me, input.PricingId },
            tx
        );
        await tx.CommitAsync();
        return StatusCode(201, await paymentReader.PaymentAsync(payment.Id, includeStudent: false));
    }
}
