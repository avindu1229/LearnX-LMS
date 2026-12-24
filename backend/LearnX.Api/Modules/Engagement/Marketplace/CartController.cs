namespace LearnX.Api.Modules.Engagement;

/// <summary>The student's shopping cart.</summary>
[ApiController]
[Route("api")]
public sealed class CartController(CartReader cartReader, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>My cart.</summary>
    [HttpGet("cart")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Cart() => Ok(await cartReader.CartAsync(User.GetUserId()));

    /// <summary>Puts a course in the cart.</summary>
    [HttpPost("cart/items")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> AddToCart(CartAdd input)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var month = await MonthForSale.FindAsync(conn, input.PricingId);
        if (month is null)
            return NotFound();
        if (await MonthForSale.HasMonthAsync(conn, me, month))
            return this.Error(409, MonthForSale.HasItText, ErrorCodes.Duplicate);
        var added = await conn.ExecuteAsync(
            """
            INSERT INTO cart_items (student_id, course_pricing_id, price_snapshot)
            VALUES (@me, @PricingId, @Price) ON CONFLICT DO NOTHING
            """,
            new { me, input.PricingId, month.Price }
        );
        if (added == 0)
            return this.Error(409, "This month is already in your cart.", ErrorCodes.Duplicate);
        return StatusCode(201, await cartReader.CartAsync(me));
    }

    /// <summary>Takes one course out of the cart.</summary>
    [HttpDelete("cart/items/{id:int}")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> RemoveFromCart(int id)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var n = await conn.ExecuteAsync("DELETE FROM cart_items WHERE id = @id AND student_id = @me", new { id, me });
        return n == 0 ? NotFound() : Ok(await cartReader.CartAsync(me));
    }

    /// <summary>Empties the cart.</summary>
    [HttpDelete("cart")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> ClearCart()
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM cart_items WHERE student_id = @me", new { me = User.GetUserId() });
        return NoContent();
    }
}
