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
        var p = await conn.QuerySingleOrDefaultAsync<(int CourseId, string Period, decimal Price)?>(
            """
            SELECT p.course_id, p.period, p.price FROM course_pricing p JOIN courses c ON c.id = p.course_id
            WHERE p.id = @PricingId AND p.is_active AND c.status = 'PUBLISHED'
              AND p.period >= to_char(now(), 'YYYY-MM')
            """,
            new { input.PricingId }
        );
        if (p is null)
            return NotFound();
        var blocked = await conn.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS (SELECT 1 FROM enrollments WHERE student_id = @me AND course_id = @CourseId
                AND status = 'ACTIVE')
                OR EXISTS (SELECT 1 FROM course_registrations WHERE student_id = @me AND course_id = @CourseId
                    AND period = @Period AND status NOT IN ('CANCELLED', 'REJECTED'))
                OR EXISTS (SELECT 1 FROM cart_items WHERE student_id = @me AND course_pricing_id = @PricingId)
            """,
            new { me, p.Value.CourseId, p.Value.Period, input.PricingId }
        );
        if (blocked)
            return this.Error(409, "You already have this course (or it is in your cart).", ErrorCodes.Duplicate);
        await conn.ExecuteAsync(
            """
            INSERT INTO cart_items (student_id, course_pricing_id, price_snapshot)
            VALUES (@me, @PricingId, @Price)
            """,
            new { me, input.PricingId, p.Value.Price }
        );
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
