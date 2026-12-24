using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Engagement;

/// <summary>The steps after a student sent a slip. The same for an uploaded slip and for WhatsApp.</summary>
public sealed class SlipSteps(INotificationService notifications)
{
    /// <summary>The payment now waits for the admin. A payment that was rejected starts again.</summary>
    public static async Task WaitForAdminAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int paymentId, int studentId, string channel
    )
    {
        var args = new { paymentId, studentId, channel, action = channel == "UPLOAD" ? "SLIP_UPLOADED" : "SLIP_ON_WHATSAPP" };
        await conn.ExecuteAsync(
            """
            UPDATE payments SET status = 'PENDING', slip_channel = @channel, submitted_at = now(),
                rejection_reason = NULL, verified_at = NULL, verified_by = NULL
            WHERE id = @paymentId;
            UPDATE course_registrations SET status = 'PAYMENT_SUBMITTED', updated_at = now()
            WHERE payment_id = @paymentId AND status IN ('PENDING_PAYMENT', 'REJECTED');
            INSERT INTO payment_history (payment_id, action, by_user) VALUES (@paymentId, @action, @studentId);
            """,
            args,
            tx
        );
    }

    /// <summary>Tells every admin that there is a slip to check.</summary>
    public async Task TellAdminsAsync(NpgsqlConnection conn, int paymentId, string message)
    {
        var admins = await conn.QueryAsync<int>("SELECT id FROM users WHERE role = 'admin' AND status = 'ACTIVE'");
        await notifications.NotifyManyAsync(
            admins,
            new NotificationRequest(
                "PAYMENT", "Payment slip to check", message, "/admin/payments", "PAYMENT", paymentId
            )
        );
    }
}
