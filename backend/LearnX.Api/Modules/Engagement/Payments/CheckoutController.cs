namespace LearnX.Api.Modules.Engagement;

/// <summary>Turns the cart into one payment with a reference number.</summary>
[ApiController]
[Route("api")]
public sealed class CheckoutController(
    NpgsqlDataSource db, PaymentReader paymentReader, PaymentSettingsStore settings
) : ControllerBase
{
    /// <summary>One payment (unique reference) + one PENDING_PAYMENT registration per cart item, in one transaction. The cart is emptied.</summary>
    [HttpPost("registrations/checkout")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Checkout()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var items = await CheckoutSteps.LockCartAsync(conn, tx, me);
        if (items.Count == 0)
            return this.Error(409, "Your cart is empty.", ErrorCodes.InvalidState);
        if (items.Any(i => i.Price != i.Snapshot))
            return this.Error(409, "A price changed since you added it. Please check your cart.", "price_changed");

        var payment = await CheckoutSteps.CreatePaymentAsync(conn, tx, me, items.Sum(i => i.Price));
        try
        {
            foreach (var item in items)
                await CheckoutSteps.CreateRegistrationAsync(conn, tx, me, payment.Id, item);
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            const string message = "You already registered for one of these courses for that month.";
            return this.Error(409, message, ErrorCodes.Duplicate);
        }
        await conn.ExecuteAsync(
            "INSERT INTO payment_history (payment_id, action, by_user) VALUES (@Id, 'CREATED', @me)",
            new { payment.Id, me },
            tx
        );
        await conn.ExecuteAsync("DELETE FROM cart_items WHERE student_id = @me", new { me }, tx);
        await tx.CommitAsync();
        return StatusCode(
            201,
            new
            {
                payment = await paymentReader.PaymentAsync(payment.Id, includeStudent: false),
                bank = await settings.ReadAsync(),
                instructions = $"Pay the total to the account below and write the reference {payment.Reference} on the slip. Then send the slip on WhatsApp or upload it.",
            }
        );
    }
}
