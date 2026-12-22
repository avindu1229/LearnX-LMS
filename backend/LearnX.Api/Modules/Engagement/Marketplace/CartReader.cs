namespace LearnX.Api.Modules.Engagement;

/// <summary>Reads the cart with today's prices.</summary>
public sealed class CartReader(NpgsqlDataSource db)
{
    /// <summary>The cart with its total price.</summary>
    public async Task<object> CartAsync(int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = (
            await conn.QueryAsync<CartRow>(
                """
                SELECT ci.id, p.id AS pricing_id, c.id AS course_id, c.course_code, c.title AS course_title,
                    p.period, p.price, ci.price_snapshot AS snapshot
                FROM cart_items ci JOIN course_pricing p ON p.id = ci.course_pricing_id
                JOIN courses c ON c.id = p.course_id
                WHERE ci.student_id = @me ORDER BY ci.added_at
                """,
                new { me }
            )
        ).ToList();
        return new
        {
            items = rows.Select(r => new
            {
                r.Id,
                r.PricingId,
                r.CourseId,
                r.CourseCode,
                r.CourseTitle,
                r.Period,
                periodLabel = PeriodText.PeriodLabel(r.Period),
                r.Price,
                currency = "LKR",
                priceChanged = r.Price != r.Snapshot,
            }),
            total = rows.Sum(r => r.Price),
            currency = "LKR",
        };
    }
}

/// <summary>One course in the cart.</summary>
public sealed class CartRow
{
    public int Id { get; init; }
    public int PricingId { get; init; }
    public int CourseId { get; init; }
    public string CourseCode { get; init; } = "";
    public string CourseTitle { get; init; } = "";
    public string Period { get; init; } = "";
    public decimal Price { get; init; }
    public decimal Snapshot { get; init; }
}
