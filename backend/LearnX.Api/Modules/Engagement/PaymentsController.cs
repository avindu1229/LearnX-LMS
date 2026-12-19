using System.ComponentModel.DataAnnotations;
using Dapper;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Common.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Engagement;

public sealed record ApprovePaymentRequest(string? VerificationNotes);
public sealed record RejectPaymentRequest([Required, MinLength(3), MaxLength(500)] string Reason, string? VerificationNotes);
public sealed record UpdateCourseStatusRequest([Required] string Status);
public sealed record UpdateEnrollmentStatusRequest([Required] string Status);

[ApiController]
[Route("api/payments")]
[Authorize]
public sealed class PaymentsController(NpgsqlDataSource db, PaymentsService payments) : ControllerBase
{
    [HttpGet("mine")]
    [Authorize(Roles = Roles.Student)]
    public Task<IReadOnlyList<PaymentSubmissionDto>> Mine() =>
        payments.LoadSubmissionsAsync("WHERE ps.student_id = @me", new { me = User.GetUserId() });

    [HttpGet]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public Task<IReadOnlyList<PaymentSubmissionDto>> List([FromQuery] string? status)
    {
        var normalized = string.IsNullOrWhiteSpace(status) ? null : status.Trim().ToUpperInvariant();
        if (User.IsInRole(Roles.Admin))
        {
            return payments.LoadSubmissionsAsync(
                "WHERE (@status IS NULL OR ps.status = @status)",
                new { status = normalized });
        }

        return payments.LoadSubmissionsAsync("""
            WHERE (@status IS NULL OR ps.status = @status)
              AND EXISTS (
                  SELECT 1 FROM payment_submission_items psi
                  JOIN courses c ON c.id = psi.course_id
                  WHERE psi.payment_id = ps.id AND c.lecturer_id = @me
              )
            """, new { status = normalized, me = User.GetUserId() });
    }

    [HttpGet("{id:long}/slip")]
    public async Task<IActionResult> DownloadSlip(long id)
    {
        await using var conn = await db.OpenConnectionAsync();
        var row = await conn.QuerySingleOrDefaultAsync<(int StudentId, string SlipFileName, string SlipStorageKey, string SlipContentType)>(
            "SELECT student_id, slip_file_name, slip_storage_key, slip_content_type FROM payment_submissions WHERE id = @id",
            new { id });

        if (row == default) return NotFound(new { error = "Payment submission not found." });

        var me = User.GetUserId();
        if (User.IsInRole(Roles.Student))
        {
            if (row.StudentId != me) return Forbid();
        }
        else if (User.IsInRole(Roles.Lecturer))
        {
            var teachesAny = await conn.ExecuteScalarAsync<bool>("""
                SELECT EXISTS (
                    SELECT 1 FROM payment_submission_items psi
                    JOIN courses c ON c.id = psi.course_id
                    WHERE psi.payment_id = @id AND c.lecturer_id = @me
                )
                """, new { id, me });
            if (!teachesAny) return Forbid();
        }
        else if (!User.IsInRole(Roles.Admin))
        {
            return Forbid();
        }

        var path = Path.Combine(payments.GetSlipDirectory(), Path.GetFileName(row.SlipStorageKey));
        if (!System.IO.File.Exists(path)) return NotFound(new { error = "Slip file not found on server." });

        return PhysicalFile(path, row.SlipContentType, row.SlipFileName);
    }

    [HttpPost("{id:long}/approve")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Approve(long id, [FromBody] ApprovePaymentRequest? req)
    {
        var me = User.GetUserId();
        var isAdmin = User.IsInRole(Roles.Admin);

        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();

        var sub = await conn.QuerySingleOrDefaultAsync<(long Id, int StudentId, string Status, string Email, string FullName)>("""
            SELECT ps.id, ps.student_id, ps.status, u.email, u.full_name
            FROM payment_submissions ps
            JOIN users u ON u.id = ps.student_id
            WHERE ps.id = @id
            FOR UPDATE OF ps
            """, new { id }, tx);

        if (sub == default) return NotFound(new { error = "Payment submission not found." });
        if (!isAdmin && !await LecturerCanReviewAsync(conn, tx, id, me)) return Forbid();
        if (sub.Status != "PENDING")
            return Conflict(new { error = "This payment submission has already been reviewed." });

        var notes = string.IsNullOrWhiteSpace(req?.VerificationNotes) ? null : req.VerificationNotes.Trim();
        await conn.ExecuteAsync("""
            UPDATE payment_submissions
            SET status = 'APPROVED',
                verification_notes = @notes,
                rejection_reason = NULL,
                reviewed_by = @me,
                reviewed_at = now()
            WHERE id = @id
            """, new { id, notes, me }, tx);

        var enrollmentIds = (await conn.QueryAsync<int>(
            "SELECT enrollment_id FROM payment_submission_items WHERE payment_id = @id",
            new { id }, tx)).ToList();

        if (enrollmentIds.Count > 0)
        {
            await conn.ExecuteAsync(
                "UPDATE enrollments SET status = 'ACTIVE' WHERE id = ANY(@enrollmentIds)",
                new { enrollmentIds }, tx);
        }

        await tx.CommitAsync();
        await payments.NotifyStudentApprovedAsync(sub.StudentId, sub.Email, sub.FullName, id, enrollmentIds);
        return NoContent();
    }

    [HttpPost("{id:long}/reject")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Reject(long id, [FromBody] RejectPaymentRequest req)
    {
        var me = User.GetUserId();
        var isAdmin = User.IsInRole(Roles.Admin);

        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();

        var sub = await conn.QuerySingleOrDefaultAsync<(long Id, int StudentId, string Status, string Email, string FullName)>("""
            SELECT ps.id, ps.student_id, ps.status, u.email, u.full_name
            FROM payment_submissions ps
            JOIN users u ON u.id = ps.student_id
            WHERE ps.id = @id
            FOR UPDATE OF ps
            """, new { id }, tx);

        if (sub == default) return NotFound(new { error = "Payment submission not found." });
        if (!isAdmin && !await LecturerCanReviewAsync(conn, tx, id, me)) return Forbid();
        if (sub.Status != "PENDING")
            return Conflict(new { error = "This payment submission has already been reviewed." });

        var reason = req.Reason.Trim();
        var notes = string.IsNullOrWhiteSpace(req.VerificationNotes) ? null : req.VerificationNotes.Trim();
        await conn.ExecuteAsync("""
            UPDATE payment_submissions
            SET status = 'REJECTED',
                rejection_reason = @reason,
                verification_notes = @notes,
                reviewed_by = @me,
                reviewed_at = now()
            WHERE id = @id
            """, new { id, reason, notes, me }, tx);

        await tx.CommitAsync();
        await payments.NotifyStudentRejectedAsync(sub.StudentId, sub.Email, sub.FullName, id, reason);
        return NoContent();
    }

    private static async Task<bool> LecturerCanReviewAsync(NpgsqlConnection conn, NpgsqlTransaction tx, long paymentId, int lecturerId)
    {
        var counts = await conn.QuerySingleAsync<(int Total, int Owned)>("""
            SELECT count(*)::int AS total,
                   count(*) FILTER (WHERE c.lecturer_id = @lecturerId)::int AS owned
            FROM payment_submission_items psi
            JOIN courses c ON c.id = psi.course_id
            WHERE psi.payment_id = @paymentId
            """, new { paymentId, lecturerId }, tx);
        return counts.Total > 0 && counts.Total == counts.Owned;
    }
}

[ApiController]
[Route("api/engagement/admin")]
[Authorize(Roles = Roles.Admin)]
public sealed class AdminRegistrationController(NpgsqlDataSource db, INotificationService notifications) : ControllerBase
{
    private static readonly HashSet<string> CourseStatuses = new(StringComparer.Ordinal) { "DRAFT", "PUBLISHED", "ARCHIVED" };
    private static readonly HashSet<string> EnrollmentStatuses = new(StringComparer.Ordinal) { "PENDING_PAYMENT", "ACTIVE", "CANCELLED" };

    [HttpGet("courses")]
    public async Task<IEnumerable<AdminCourseDto>> Courses()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<AdminCourseDto>("""
            SELECT c.id, c.course_code, c.title, s.name AS subject_name, u.full_name AS lecturer_name,
                   c.price_lkr, c.status,
                   count(e.id) FILTER (WHERE e.status = 'ACTIVE')::int AS active_enrollments
            FROM courses c
            JOIN subjects s ON s.id = c.subject_id
            JOIN users u ON u.id = c.lecturer_id
            LEFT JOIN enrollments e ON e.course_id = c.id
            GROUP BY c.id, s.name, u.full_name
            ORDER BY c.course_code
            """);
    }

    [HttpPost("courses/{courseId:int}/status")]
    public async Task<IActionResult> UpdateCourseStatus(int courseId, [FromBody] UpdateCourseStatusRequest req)
    {
        var status = req.Status.Trim().ToUpperInvariant();
        if (!CourseStatuses.Contains(status))
            return BadRequest(new { error = "Status must be DRAFT, PUBLISHED, or ARCHIVED." });

        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.ExecuteAsync(
            "UPDATE courses SET status = @status, updated_at = now() WHERE id = @courseId",
            new { courseId, status });
        return rows == 0 ? NotFound(new { error = "Course not found." }) : NoContent();
    }

    [HttpGet("enrollments")]
    public async Task<IEnumerable<AdminEnrollmentDto>> Enrollments([FromQuery] string? status)
    {
        var normalized = string.IsNullOrWhiteSpace(status) ? null : status.Trim().ToUpperInvariant();
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<AdminEnrollmentDto>("""
            SELECT e.id, e.student_id, u.full_name AS student_name, u.email AS student_email,
                   e.course_id, c.course_code, c.title AS course_title, e.status, e.enrolled_at
            FROM enrollments e
            JOIN users u ON u.id = e.student_id
            JOIN courses c ON c.id = e.course_id
            WHERE (@status IS NULL OR e.status = @status)
            ORDER BY e.enrolled_at DESC
            LIMIT 100
            """, new { status = normalized });
    }

    [HttpPost("enrollments/{enrollmentId:int}/status")]
    public async Task<IActionResult> UpdateEnrollmentStatus(int enrollmentId, [FromBody] UpdateEnrollmentStatusRequest req)
    {
        var status = req.Status.Trim().ToUpperInvariant();
        if (!EnrollmentStatuses.Contains(status))
            return BadRequest(new { error = "Status must be PENDING_PAYMENT, ACTIVE, or CANCELLED." });

        await using var conn = await db.OpenConnectionAsync();
        var info = await conn.QuerySingleOrDefaultAsync<(int StudentId, string CourseCode)>(
            """
            UPDATE enrollments e
            SET status = @status
            FROM courses c
            WHERE e.id = @enrollmentId AND c.id = e.course_id
            RETURNING e.student_id, c.course_code
            """,
            new { enrollmentId, status });

        if (info == default) return NotFound(new { error = "Enrolment not found." });

        await notifications.NotifyAsync(
            info.StudentId,
            "Registration status updated",
            $"Your registration for {info.CourseCode} is now {status.Replace('_', ' ').ToLowerInvariant()}.",
            "/student/register-courses");

        return NoContent();
    }
}
