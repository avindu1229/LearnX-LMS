using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Engagement;

/// <summary>The admin approves a payment. The student gets the courses at the same moment.</summary>
[ApiController]
[Route("api")]
public sealed class ApprovePaymentController(
    NpgsqlDataSource db, IEnrollmentService enrollments, IActivityLogger activity,
    INotificationService notifications, PaymentReader paymentReader
) : ControllerBase
{
    /// <summary>One transaction: payment APPROVED, registrations ACTIVE and the student enrolled (M2's IEnrollmentService).</summary>
    [HttpPost("admin/payments/{id:int}/approve")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Approve(int id)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var p = await conn.QuerySingleOrDefaultAsync<(int StudentId, string Status, string Reference)?>(
            "SELECT student_id, status, reference FROM payments WHERE id = @id FOR UPDATE",
            new { id },
            tx
        );
        if (p is null)
            return NotFound();
        if (p.Value.Status != "PENDING")
            return this.Error(409, "Only a payment waiting for checking can be approved.", ErrorCodes.InvalidState);
        await conn.ExecuteAsync(
            "UPDATE payments SET status = 'APPROVED', verified_at = now(), verified_by = @me WHERE id = @id",
            new { id, me },
            tx
        );
        var courses = (
            await conn.QueryAsync<int>(
                """
                UPDATE course_registrations SET status = 'ACTIVE', updated_at = now() WHERE payment_id = @id
                  AND status = 'PAYMENT_SUBMITTED' RETURNING course_id
                """,
                new { id },
                tx
            )
        ).ToList();
        foreach (var courseId in courses)
            await enrollments.ActivateAsync(conn, tx, p.Value.StudentId, courseId, "PAYMENT");
        await conn.ExecuteAsync(
            "INSERT INTO payment_history (payment_id, action, by_user) VALUES (@id, 'APPROVED', @me)",
            new { id, me },
            tx
        );
        await tx.CommitAsync();
        await activity.LogAsync(p.Value.StudentId, "PAYMENT_APPROVED", $"Payment {p.Value.Reference} approved", me);
        await notifications.NotifyAsync(
            p.Value.StudentId,
            new NotificationRequest(
                "PAYMENT",
                "Payment approved",
                $"Payment {p.Value.Reference} was approved. Your courses are open now.",
                "/courses",
                "PAYMENT",
                id,
                Email: true
            )
        );
        return Ok(await paymentReader.PaymentAsync(id, true));
    }
}
