namespace LearnX.Api.Modules.Engagement;

/// <summary>Finds a month that is on sale, and checks if a student has it already.</summary>
public static class MonthForSale
{
    public const string HasItText = "You already have this month, or a payment for it is waiting.";

    /// <summary>Course c is on sale: published, with a class, and with a price for this month or later.</summary>
    public const string CourseOnSaleSql = """
        c.status = 'PUBLISHED' AND EXISTS (SELECT 1 FROM course_packages k WHERE k.course_id = c.id)
          AND EXISTS (SELECT 1 FROM course_pricing p WHERE p.course_id = c.id AND p.is_active
              AND p.period >= to_char(now(), 'YYYY-MM'))
        """;

    /// <summary>
    /// The state of month p for student @me: OPEN, PENDING, IN_CART or NONE.
    /// OPEN: the student has the whole course, or this month in every class of the course.
    /// </summary>
    public const string StateSql = """
        CASE
          WHEN EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = @me AND e.course_id = p.course_id
              AND e.status = 'ACTIVE' AND (e.full_access OR NOT EXISTS (
                  SELECT 1 FROM course_packages k WHERE k.course_id = p.course_id AND NOT EXISTS (
                      SELECT 1 FROM month_access a WHERE a.student_id = @me AND a.package_id = k.id
                        AND a.period = p.period)))) THEN 'OPEN'
          WHEN EXISTS (SELECT 1 FROM course_registrations r WHERE r.student_id = @me
              AND r.course_id = p.course_id AND r.period = p.period
              AND r.status IN ('PENDING_PAYMENT', 'PAYMENT_SUBMITTED')) THEN 'PENDING'
          WHEN EXISTS (SELECT 1 FROM cart_items i WHERE i.student_id = @me
              AND i.course_pricing_id = p.id) THEN 'IN_CART'
          ELSE 'NONE' END
        """;

    /// <summary>The month with its price, or null when it is not on sale.</summary>
    public static Task<CartRow?> FindAsync(NpgsqlConnection conn, int pricingId) =>
        conn.QuerySingleOrDefaultAsync<CartRow>(
            $"""
            SELECT p.id AS pricing_id, p.course_id, p.period, p.price
            FROM course_pricing p JOIN courses c ON c.id = p.course_id
            WHERE p.id = @pricingId AND p.is_active
              AND p.period >= to_char(now(), 'YYYY-MM') AND {CourseOnSaleSql}
            """,
            new { pricingId }
        );

    /// <summary>True when the student has the month, or a payment for it is waiting.</summary>
    public static async Task<bool> HasMonthAsync(NpgsqlConnection conn, int me, CartRow item)
    {
        var state = await conn.ExecuteScalarAsync<string>(
            $"SELECT {StateSql} FROM course_pricing p WHERE p.id = @PricingId",
            new { me, item.PricingId }
        );
        return state is "OPEN" or "PENDING";
    }
}
