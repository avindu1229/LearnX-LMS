using Dapper;
using LearnX.Api.Common.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Engagement;

[ApiController]
[Route("api/registration")]
[Authorize]
public sealed class RegistrationController(NpgsqlDataSource db, PaymentsService payments) : ControllerBase
{
    [HttpGet("catalog")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IEnumerable<CatalogCourseDto>> Catalog([FromQuery] string? search)
    {
        var me = User.GetUserId();
        var term = string.IsNullOrWhiteSpace(search) ? null : $"%{search.Trim()}%";

        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<CatalogCourseDto>("""
            SELECT c.id, c.course_code, c.title, c.description,
                   s.name AS subject_name, u.full_name AS lecturer_name,
                   c.semester, c.academic_year, c.price_lkr, c.status,
                   e.id AS enrollment_id, e.status AS enrollment_status
            FROM courses c
            JOIN subjects s ON s.id = c.subject_id
            JOIN users u ON u.id = c.lecturer_id
            LEFT JOIN enrollments e ON e.course_id = c.id AND e.student_id = @me
            WHERE c.status = 'PUBLISHED'
              AND (@term IS NULL OR c.title ILIKE @term OR c.course_code ILIKE @term OR s.name ILIKE @term)
            ORDER BY c.course_code
            """, new { me, term });
    }

    [HttpGet("instructions")]
    [Authorize(Roles = Roles.Student)]
    public BankInstructionsDto Instructions() => payments.GetBankInstructions();

    [HttpGet("enrollments")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IEnumerable<StudentEnrollmentDto>> MyEnrollments()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<StudentEnrollmentDto>("""
            SELECT e.id, e.course_id, c.course_code, c.title,
                   s.name AS subject_name, u.full_name AS lecturer_name,
                   c.price_lkr, e.status, e.enrolled_at,
                   lp.id AS latest_payment_id, lp.status AS latest_payment_status
            FROM enrollments e
            JOIN courses c ON c.id = e.course_id
            JOIN subjects s ON s.id = c.subject_id
            JOIN users u ON u.id = c.lecturer_id
            LEFT JOIN LATERAL (
                SELECT ps.id, ps.status
                FROM payment_submission_items psi
                JOIN payment_submissions ps ON ps.id = psi.payment_id
                WHERE psi.enrollment_id = e.id
                ORDER BY ps.created_at DESC, ps.id DESC
                LIMIT 1
            ) lp ON true
            WHERE e.student_id = @me
            ORDER BY e.enrolled_at DESC
            """, new { me });
    }

    [HttpPost("checkout")]
    [Authorize(Roles = Roles.Student)]
    [RequestSizeLimit(PaymentsService.MaxSlipBytes + 1024 * 1024)]
    public async Task<IActionResult> Checkout(
        [FromForm] int[] courseIds,
        [FromForm] string? paymentReference,
        IFormFile? slip,
        CancellationToken ct)
    {
        var distinctCourseIds = courseIds.Where(id => id > 0).Distinct().ToArray();
        if (distinctCourseIds.Length == 0)
            return BadRequest(new { error = "Select at least one course to register." });

        (string StorageKey, string SafeName, string ContentType, long SizeBytes) saved;
        try
        {
            saved = await payments.SaveSlipAsync(slip, ct);
        }
        catch (SlipValidationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }

        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync(ct);
        try
        {
            var courses = (await conn.QueryAsync<(int Id, string CourseCode, decimal PriceLkr, string Status)>(
                "SELECT id, course_code, price_lkr, status FROM courses WHERE id = ANY(@ids)",
                new { ids = distinctCourseIds }, tx)).ToList();

            if (courses.Count != distinctCourseIds.Length)
            {
                payments.DeleteSlipIfExists(saved.StorageKey);
                return BadRequest(new { error = "One or more selected courses were not found." });
            }

            if (courses.Any(c => c.Status != "PUBLISHED"))
            {
                payments.DeleteSlipIfExists(saved.StorageKey);
                return BadRequest(new { error = "Only published courses can be registered." });
            }

            var existingEnrollments = (await conn.QueryAsync<(int Id, int CourseId, string Status)>(
                "SELECT id, course_id, status FROM enrollments WHERE student_id = @me AND course_id = ANY(@ids)",
                new { me, ids = distinctCourseIds }, tx)).ToDictionary(x => x.CourseId);

            if (existingEnrollments.Values.Any(e => e.Status == "ACTIVE"))
            {
                payments.DeleteSlipIfExists(saved.StorageKey);
                return BadRequest(new { error = "You are already actively enrolled in one of the selected courses." });
            }

            var enrollmentIds = new Dictionary<int, int>();
            foreach (var c in courses)
            {
                if (existingEnrollments.TryGetValue(c.Id, out var existing))
                {
                    var hasPendingPayment = await conn.ExecuteScalarAsync<bool>("""
                        SELECT EXISTS (
                            SELECT 1 FROM payment_submission_items psi
                            JOIN payment_submissions ps ON ps.id = psi.payment_id
                            WHERE psi.enrollment_id = @eid AND ps.status = 'PENDING'
                        )
                        """, new { eid = existing.Id }, tx);
                    if (hasPendingPayment)
                    {
                        payments.DeleteSlipIfExists(saved.StorageKey);
                        return BadRequest(new { error = $"Course {c.CourseCode} already has a payment pending verification." });
                    }

                    await conn.ExecuteAsync(
                        "UPDATE enrollments SET status = 'PENDING_PAYMENT', enrolled_at = now() WHERE id = @eid",
                        new { eid = existing.Id }, tx);
                    enrollmentIds[c.Id] = existing.Id;
                }
                else
                {
                    var eid = await conn.ExecuteScalarAsync<int>("""
                        INSERT INTO enrollments (student_id, course_id, status)
                        VALUES (@me, @courseId, 'PENDING_PAYMENT')
                        RETURNING id
                        """, new { me, courseId = c.Id }, tx);
                    enrollmentIds[c.Id] = eid;
                }
            }

            var totalAmount = courses.Sum(c => c.PriceLkr);
            var trimmedRef = string.IsNullOrWhiteSpace(paymentReference) ? null : paymentReference.Trim();

            var paymentId = await conn.ExecuteScalarAsync<long>("""
                INSERT INTO payment_submissions (
                    student_id, total_amount_lkr, payment_reference,
                    slip_file_name, slip_storage_key, slip_content_type, slip_size_bytes, status)
                VALUES (
                    @me, @totalAmount, @trimmedRef,
                    @safeName, @storageKey, @contentType, @sizeBytes, 'PENDING')
                RETURNING id
                """, new
            {
                me,
                totalAmount,
                trimmedRef,
                safeName = saved.SafeName,
                storageKey = saved.StorageKey,
                contentType = saved.ContentType,
                sizeBytes = saved.SizeBytes
            }, tx);

            foreach (var c in courses)
            {
                await conn.ExecuteAsync("""
                    INSERT INTO payment_submission_items (payment_id, enrollment_id, course_id, amount_lkr)
                    VALUES (@paymentId, @enrollmentId, @courseId, @priceLkr)
                    """, new { paymentId, enrollmentId = enrollmentIds[c.Id], courseId = c.Id, priceLkr = c.PriceLkr }, tx);
            }

            await tx.CommitAsync(ct);
            return Ok(new { paymentId, totalAmountLkr = totalAmount, status = "PENDING" });
        }
        catch
        {
            payments.DeleteSlipIfExists(saved.StorageKey);
            throw;
        }
    }

    [HttpPost("payments/{paymentId:long}/resubmit")]
    [Authorize(Roles = Roles.Student)]
    [RequestSizeLimit(PaymentsService.MaxSlipBytes + 1024 * 1024)]
    public async Task<IActionResult> Resubmit(
        long paymentId,
        [FromForm] string? paymentReference,
        IFormFile? slip,
        CancellationToken ct)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();

        var original = await conn.QuerySingleOrDefaultAsync<(long Id, int StudentId, decimal TotalAmountLkr, string Status)>(
            "SELECT id, student_id, total_amount_lkr, status FROM payment_submissions WHERE id = @paymentId",
            new { paymentId });

        if (original == default) return NotFound(new { error = "Payment submission not found." });
        if (original.StudentId != me) return Forbid();
        if (original.Status != "REJECTED")
            return BadRequest(new { error = "Only rejected payment submissions can be resubmitted." });

        (string StorageKey, string SafeName, string ContentType, long SizeBytes) saved;
        try
        {
            saved = await payments.SaveSlipAsync(slip, ct);
        }
        catch (SlipValidationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }

        await using var tx = await conn.BeginTransactionAsync(ct);
        try
        {
            var items = (await conn.QueryAsync<(int EnrollmentId, int CourseId, decimal AmountLkr)>(
                "SELECT enrollment_id, course_id, amount_lkr FROM payment_submission_items WHERE payment_id = @paymentId",
                new { paymentId }, tx)).ToList();

            var trimmedRef = string.IsNullOrWhiteSpace(paymentReference) ? null : paymentReference.Trim();
            var newPaymentId = await conn.ExecuteScalarAsync<long>("""
                INSERT INTO payment_submissions (
                    student_id, total_amount_lkr, payment_reference,
                    slip_file_name, slip_storage_key, slip_content_type, slip_size_bytes,
                    status, resubmitted_from_id)
                VALUES (
                    @me, @totalAmount, @trimmedRef,
                    @safeName, @storageKey, @contentType, @sizeBytes,
                    'PENDING', @paymentId)
                RETURNING id
                """, new
            {
                me,
                totalAmount = original.TotalAmountLkr,
                trimmedRef,
                safeName = saved.SafeName,
                storageKey = saved.StorageKey,
                contentType = saved.ContentType,
                sizeBytes = saved.SizeBytes,
                paymentId
            }, tx);

            foreach (var item in items)
            {
                await conn.ExecuteAsync("""
                    INSERT INTO payment_submission_items (payment_id, enrollment_id, course_id, amount_lkr)
                    VALUES (@newPaymentId, @EnrollmentId, @CourseId, @AmountLkr)
                    """, new { newPaymentId, item.EnrollmentId, item.CourseId, item.AmountLkr }, tx);

                await conn.ExecuteAsync(
                    "UPDATE enrollments SET status = 'PENDING_PAYMENT' WHERE id = @eid AND status != 'ACTIVE'",
                    new { eid = item.EnrollmentId }, tx);
            }

            await tx.CommitAsync(ct);
            return Ok(new { paymentId = newPaymentId, status = "PENDING" });
        }
        catch
        {
            payments.DeleteSlipIfExists(saved.StorageKey);
            throw;
        }
    }
}
