namespace LearnX.Api.Modules.Engagement;

/// <summary>Reads course registrations with the course and payment.</summary>
public static class RegistrationReader
{
    /// <summary>The registrations of one student.</summary>
    public static async Task<List<object>> RegistrationsAsync(NpgsqlConnection conn, string where, object args) =>
        (
            await conn.QueryAsync(
                """
                SELECT r.id, r.course_id, c.title AS course_title, r.period, r.price, r.status, r.payment_id,
                    p.reference, r.created_at
                FROM course_registrations r JOIN courses c ON c.id = r.course_id
                JOIN payments p ON p.id = r.payment_id
                WHERE
                """
                    + " "
                    + where
                    + " ORDER BY r.created_at DESC",
                args
            )
        )
            .Select(r =>
                (object)
                    new
                    {
                        id = (int)r.id,
                        courseId = (int)r.course_id,
                        courseTitle = (string)r.course_title,
                        period = ((string)r.period).Trim(),
                        price = (decimal)r.price,
                        status = (string)r.status,
                        paymentId = (int)r.payment_id,
                        reference = (string)r.reference,
                        createdAt = (DateTime)r.created_at,
                    }
            )
            .ToList();
}
