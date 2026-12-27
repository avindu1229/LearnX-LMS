using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Engagement;

/// <summary>
/// Who may check a payment: always the admins. Lecturers only when PAYMENT_LECTURER_VERIFY=true in .env,
/// and only when every course in the payment is their own.
/// </summary>
public sealed class PaymentVerifiers(IConfiguration config, INotificationService notifications)
{
    /// <summary>True for payment p when all its courses belong to lecturer @lecturerId.</summary>
    public const string AllCoursesMineSql = """
        EXISTS (SELECT 1 FROM course_registrations r WHERE r.payment_id = p.id)
          AND NOT EXISTS (SELECT 1 FROM course_registrations r JOIN courses c ON c.id = r.course_id
              WHERE r.payment_id = p.id AND c.lecturer_id <> @lecturerId)
        """;

    /// <summary>True when lecturers may check payments.</summary>
    public bool LecturersMayVerify => config.GetValue("PAYMENT_LECTURER_VERIFY", false);

    /// <summary>True when this lecturer may check this payment.</summary>
    public async Task<bool> MayVerifyAsync(NpgsqlConnection conn, int paymentId, int lecturerId) =>
        LecturersMayVerify
        && await conn.ExecuteScalarAsync<bool>(
            $"SELECT EXISTS (SELECT 1 FROM payments p WHERE p.id = @paymentId AND {AllCoursesMineSql})",
            new { paymentId, lecturerId }
        );

    /// <summary>Tells the admins, and the lecturer when allowed, that there is a slip to check.</summary>
    public async Task TellAsync(NpgsqlConnection conn, int paymentId, string message)
    {
        var admins = await conn.QueryAsync<int>("SELECT id FROM users WHERE role = 'admin' AND status = 'ACTIVE'");
        await notifications.NotifyManyAsync(admins, Request(message, "/admin/payments", paymentId));
        if (!LecturersMayVerify)
            return;

        // One lecturer must own all the courses. With two lecturers in one payment, only an admin can check it.
        var lecturers = await conn.QueryAsync<int>(
            """
            SELECT min(c.lecturer_id) FROM course_registrations r JOIN courses c ON c.id = r.course_id
            WHERE r.payment_id = @paymentId HAVING count(DISTINCT c.lecturer_id) = 1
            """,
            new { paymentId }
        );
        await notifications.NotifyManyAsync(lecturers, Request(message, "/lecturer/payments", paymentId));
    }

    /// <summary>The notification about a slip. The link opens this payment.</summary>
    private static NotificationRequest Request(string message, string page, int paymentId) =>
        new("PAYMENT", "Payment slip to check", message, $"{page}/{paymentId}", "PAYMENT", paymentId);
}
