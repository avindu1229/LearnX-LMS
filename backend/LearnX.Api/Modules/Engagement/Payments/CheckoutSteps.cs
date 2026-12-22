namespace LearnX.Api.Modules.Engagement;

/// <summary>The database steps of a checkout. All of them run in one transaction.</summary>
public static class CheckoutSteps
{
    /// <summary>Reads the cart and locks it, so two clicks on "Checkout" cannot create two payments.</summary>
    public static async Task<List<CartRow>> LockCartAsync(NpgsqlConnection conn, NpgsqlTransaction tx, int me)
    {
        var items = await conn.QueryAsync<CartRow>(
            """
            SELECT ci.id, p.id AS pricing_id, p.course_id, p.period, p.price, ci.price_snapshot AS snapshot
            FROM cart_items ci JOIN course_pricing p ON p.id = ci.course_pricing_id
            WHERE ci.student_id = @me FOR UPDATE OF ci
            """,
            new { me },
            tx
        );
        return items.ToList();
    }

    /// <summary>Creates the payment with a unique reference such as REG-2026-00012.</summary>
    public static Task<(int Id, string Reference)> CreatePaymentAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int me, decimal amount
    ) =>
        conn.QuerySingleAsync<(int Id, string Reference)>(
            """
            INSERT INTO payments (student_id, reference, amount)
            VALUES (@me, 'REG-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('payment_reference_seq')::text,
                5, '0'), @amount)
            RETURNING id, reference
            """,
            new { me, amount },
            tx
        );

    /// <summary>One registration (waiting for payment) for one course and month.</summary>
    public static Task CreateRegistrationAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int me, int paymentId, CartRow item
    ) =>
        conn.ExecuteAsync(
            """
            INSERT INTO course_registrations (student_id, course_id, course_pricing_id, period, price,
                payment_id)
            VALUES (@me, @CourseId, @PricingId, @Period, @Price, @paymentId)
            """,
            new { me, item.CourseId, item.PricingId, item.Period, item.Price, paymentId },
            tx
        );
}
