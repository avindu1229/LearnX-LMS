using System.ComponentModel.DataAnnotations;
using System.Globalization;
using Dapper;
using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Files;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Npgsql;

namespace LearnX.Api.Modules.Engagement;

public sealed record PricingInput(
    [Required, RegularExpression("^[0-9]{4}-(0[1-9]|1[0-2])$", ErrorMessage = "Use YYYY-MM.")] string Period,
    [Range(0, 10_000_000)] decimal Price
);

public sealed record PricingUpdate([Range(0, 10_000_000)] decimal Price, bool IsActive);

public sealed record CartAdd([Range(1, int.MaxValue)] int PricingId);

public sealed record RejectInput([Required, StringLength(500, MinimumLength = 5)] string Reason);

public sealed class SlipForm
{
    [Required]
    public IFormFile File { get; init; } = null!;

    [Required]
    public DateTime PaymentDate { get; init; }

    [Required, RegularExpression("^(BANK_TRANSFER|ONLINE_TRANSFER|CASH_DEPOSIT)$")]
    public string PaymentMethod { get; init; } = "";

    [Range(0, 10_000_000)]
    public decimal Amount { get; init; }

    [StringLength(300)]
    public string? Note { get; init; }
}

/// <summary>
/// Module 5: catalogue, monthly pricing, cart, checkout and bank-slip payments (API_CONTRACT.md §10.5–10.6).
/// Safety rules: prices always come from the database (never from the browser); only an admin approving a PENDING payment
/// makes registrations ACTIVE, inside one transaction with the enrolment; every approve/reject is logged.
/// </summary>
[ApiController]
[Route("api")]
public sealed class RegistrationController(
    NpgsqlDataSource db, CourseAccess access, IFileStorage files, IEnrollmentService enrollments,
    INotificationService notifications, IActivityLogger activity, IConfiguration config
) : ControllerBase
{
    // ---------- Catalogue (anyone) ----------

    [HttpGet("catalog/courses")]
    [AllowAnonymous]
    public async Task<IActionResult> Catalog(
        [FromQuery] string? search,
        [FromQuery] int? subjectId,
        [FromQuery] PageQuery paging
    )
    {
        var me =
            User.Identity?.IsAuthenticated == true && User.GetRole() == Roles.Student ? User.GetUserId() : (int?)null;
        const string where = """
             WHERE c.status = 'PUBLISHED' AND EXISTS (SELECT 1 FROM course_pricing p WHERE p.course_id = c.id AND p.is_active AND p.period >= to_char(now(), 'YYYY-MM'))
               AND (@subjectId::int IS NULL OR c.subject_id = @subjectId)
               AND (@search::text IS NULL OR c.title ILIKE '%' || @search || '%' OR c.course_code ILIKE '%' || @search || '%')
            """;
        var p = new
        {
            search = TextInput.Clean(search),
            subjectId,
            paging.Limit,
            paging.Offset,
        };
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>("SELECT count(*)::int FROM courses c" + where, p);
        var ids = (
            await conn.QueryAsync<int>(
                "SELECT c.id FROM courses c" + where + " ORDER BY c.title LIMIT @Limit OFFSET @Offset",
                p
            )
        ).ToList();
        var items = new List<object>();
        foreach (var id in ids)
            items.Add(await CatalogItemAsync(conn, id, me));
        return Ok(paging.ToResult(items, total));
    }

    [HttpGet("catalog/courses/{courseId:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> CatalogCourse(int courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        if (
            !await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS (SELECT 1 FROM courses WHERE id = @courseId AND status = 'PUBLISHED')",
                new { courseId }
            )
        )
            return NotFound();
        var me =
            User.Identity?.IsAuthenticated == true && User.GetRole() == Roles.Student ? User.GetUserId() : (int?)null;
        var topics = await conn.QueryAsync<string>(
            "SELECT name FROM course_topics WHERE course_id = @courseId ORDER BY order_no",
            new { courseId }
        );
        return Ok(
            new { course = await CatalogItemAsync(conn, courseId, me), topics = topics.Select(t => new { name = t }) }
        );
    }

    private static async Task<object> CatalogItemAsync(NpgsqlConnection conn, int id, int? me)
    {
        var c = await conn.QuerySingleAsync(
            """
            SELECT c.id, c.course_code, c.title, c.description, s.id AS subject_id, s.name AS subject_name, u.id AS lecturer_id, u.full_name AS lecturer_name,
                   (SELECT count(*)::int FROM course_topics t WHERE t.course_id = c.id) AS topic_count
            FROM courses c JOIN users u ON u.id = c.lecturer_id LEFT JOIN subjects s ON s.id = c.subject_id WHERE c.id = @id
            """,
            new { id }
        );
        var periods = await conn.QueryAsync<(int Id, string Period, decimal Price)>(
            "SELECT id, period, price FROM course_pricing WHERE course_id = @id AND is_active AND period >= to_char(now(), 'YYYY-MM') ORDER BY period",
            new { id }
        );
        var status = "NONE";
        if (me is { } m)
            status = await conn.ExecuteScalarAsync<string>(
                """
                SELECT CASE
                  WHEN EXISTS (SELECT 1 FROM enrollments WHERE student_id = @m AND course_id = @id AND status = 'ACTIVE') THEN 'ACTIVE'
                  WHEN EXISTS (SELECT 1 FROM course_registrations WHERE student_id = @m AND course_id = @id AND status IN ('PENDING_PAYMENT', 'PAYMENT_SUBMITTED')) THEN 'PENDING'
                  WHEN EXISTS (SELECT 1 FROM cart_items ci JOIN course_pricing p ON p.id = ci.course_pricing_id WHERE ci.student_id = @m AND p.course_id = @id) THEN 'IN_CART'
                  ELSE 'NONE' END
                """,
                new { m, id }
            ) ?? "NONE";
        return new
        {
            id = (int)c.id,
            courseCode = (string)c.course_code,
            title = (string)c.title,
            description = (string?)c.description,
            subject = c.subject_id is null ? null : new { id = (int)c.subject_id, name = (string)c.subject_name },
            lecturer = new PersonRef((int)c.lecturer_id, (string)c.lecturer_name),
            topicCount = (int)c.topic_count,
            periods = periods.Select(p => new
            {
                pricingId = p.Id,
                period = p.Period,
                label = PeriodLabel(p.Period),
                price = p.Price,
                currency = "LKR",
            }),
            myStatus = status,
        };
    }

    private static string PeriodLabel(string period) =>
        DateTime
            .ParseExact(period + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture)
            .ToString("MMMM yyyy", CultureInfo.InvariantCulture);

    // ---------- Pricing (course owner or admin) ----------

    [HttpGet("courses/{courseId:int}/pricing")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Pricing(int courseId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<(int Id, string Period, decimal Price, bool IsActive, int Registrations)>(
            """
            SELECT p.id, p.period, p.price, p.is_active, (SELECT count(*)::int FROM course_registrations r WHERE r.course_pricing_id = p.id AND r.status <> 'CANCELLED')
            FROM course_pricing p WHERE p.course_id = @courseId ORDER BY p.period
            """,
            new { courseId }
        );
        return Ok(
            rows.Select(r => new
            {
                id = r.Id,
                period = r.Period,
                label = PeriodLabel(r.Period),
                price = r.Price,
                currency = "LKR",
                isActive = r.IsActive,
                registrations = r.Registrations,
            })
        );
    }

    [HttpPost("courses/{courseId:int}/pricing")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> AddPricing(int courseId, PricingInput input)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        try
        {
            await conn.ExecuteAsync(
                "INSERT INTO course_pricing (course_id, period, price) VALUES (@courseId, @Period, @Price)",
                new { courseId, input.Period, input.Price }
            );
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "This month already has a price.", ErrorCodes.Duplicate);
        }
        return StatusCode(201, await PricingRowsAsync(courseId));
    }

    [HttpPut("pricing/{id:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> UpdatePricing(int id, PricingUpdate input)
    {
        await using var conn = await db.OpenConnectionAsync();
        var courseId = await conn.ExecuteScalarAsync<int?>(
            "SELECT course_id FROM course_pricing WHERE id = @id",
            new { id }
        );
        if (courseId is null || !await access.CanManageCourseAsync(courseId.Value, User.GetUserId(), User.GetRole()))
            return NotFound();
        await conn.ExecuteAsync(
            "UPDATE course_pricing SET price = @Price, is_active = @IsActive WHERE id = @id",
            new { id, input.Price, input.IsActive }
        );
        return Ok(await PricingRowsAsync(courseId.Value));
    }

    private async Task<object> PricingRowsAsync(int courseId) => ((OkObjectResult)await Pricing(courseId)).Value!;

    // ---------- Cart (student) ----------

    [HttpGet("cart")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Cart() => Ok(await CartAsync(User.GetUserId()));

    [HttpPost("cart/items")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> AddToCart(CartAdd input)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var p = await conn.QuerySingleOrDefaultAsync<(int CourseId, string Period, decimal Price)?>(
            """
            SELECT p.course_id, p.period, p.price FROM course_pricing p JOIN courses c ON c.id = p.course_id
            WHERE p.id = @PricingId AND p.is_active AND c.status = 'PUBLISHED' AND p.period >= to_char(now(), 'YYYY-MM')
            """,
            new { input.PricingId }
        );
        if (p is null)
            return NotFound();
        var blocked = await conn.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS (SELECT 1 FROM enrollments WHERE student_id = @me AND course_id = @CourseId AND status = 'ACTIVE')
                OR EXISTS (SELECT 1 FROM course_registrations WHERE student_id = @me AND course_id = @CourseId AND period = @Period AND status NOT IN ('CANCELLED', 'REJECTED'))
                OR EXISTS (SELECT 1 FROM cart_items WHERE student_id = @me AND course_pricing_id = @PricingId)
            """,
            new { me, p.Value.CourseId, p.Value.Period, input.PricingId }
        );
        if (blocked)
            return this.Error(409, "You already have this course (or it is in your cart).", ErrorCodes.Duplicate);
        await conn.ExecuteAsync(
            "INSERT INTO cart_items (student_id, course_pricing_id, price_snapshot) VALUES (@me, @PricingId, @Price)",
            new { me, input.PricingId, p.Value.Price }
        );
        return StatusCode(201, await CartAsync(me));
    }

    [HttpDelete("cart/items/{id:int}")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> RemoveFromCart(int id)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var n = await conn.ExecuteAsync("DELETE FROM cart_items WHERE id = @id AND student_id = @me", new { id, me });
        return n == 0 ? NotFound() : Ok(await CartAsync(me));
    }

    [HttpDelete("cart")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> ClearCart()
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM cart_items WHERE student_id = @me", new { me = User.GetUserId() });
        return NoContent();
    }

    private sealed class CartRow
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

    private async Task<object> CartAsync(int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = (
            await conn.QueryAsync<CartRow>(
                """
                SELECT ci.id, p.id AS pricing_id, c.id AS course_id, c.course_code, c.title AS course_title, p.period, p.price, ci.price_snapshot AS snapshot
                FROM cart_items ci JOIN course_pricing p ON p.id = ci.course_pricing_id JOIN courses c ON c.id = p.course_id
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
                periodLabel = PeriodLabel(r.Period),
                r.Price,
                currency = "LKR",
                priceChanged = r.Price != r.Snapshot,
            }),
            total = rows.Sum(r => r.Price),
            currency = "LKR",
        };
    }

    // ---------- Checkout and registrations (student) ----------

    [HttpGet("payments/bank-details")]
    [Authorize]
    public IActionResult BankDetails() => Ok(Bank());

    private object Bank() =>
        new
        {
            bankName = config["PAYMENT_BANK_NAME"] ?? "Bank of Ceylon",
            accountName = config["PAYMENT_ACCOUNT_NAME"] ?? "LearnX Education (Pvt) Ltd",
            accountNumber = config["PAYMENT_ACCOUNT_NUMBER"] ?? "0000 0000 0000",
            branch = config["PAYMENT_BRANCH"] ?? "Colombo",
        };

    /// <summary>One payment (unique reference) + one PENDING_PAYMENT registration per cart item, in one transaction. The cart is emptied.</summary>
    [HttpPost("registrations/checkout")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Checkout()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var items = await LockCartAsync(conn, tx, me);
        if (items.Count == 0)
            return this.Error(409, "Your cart is empty.", ErrorCodes.InvalidState);
        if (items.Any(i => i.Price != i.Snapshot))
            return this.Error(409, "A price changed since you added it. Please check your cart.", "price_changed");

        var payment = await CreatePaymentAsync(conn, tx, me, items.Sum(i => i.Price));
        try
        {
            foreach (var item in items)
                await CreateRegistrationAsync(conn, tx, me, payment.Id, item);
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            const string message = "You already registered for one of these courses for that month.";
            return this.Error(409, message, ErrorCodes.Duplicate);
        }
        await conn.ExecuteAsync(
            "INSERT INTO payment_history (payment_id, action, by_user) VALUES (@Id, 'CREATED', @me)",
            new { payment.Id, me },
            tx
        );
        await conn.ExecuteAsync("DELETE FROM cart_items WHERE student_id = @me", new { me }, tx);
        await tx.CommitAsync();
        return StatusCode(
            201,
            new
            {
                payment = await PaymentAsync(payment.Id, includeStudent: false),
                bank = Bank(),
                instructions = $"Pay the total to the account below and write the reference {payment.Reference} on the slip. Then upload a photo or PDF of the slip.",
            }
        );
    }

    [HttpGet("me/registrations")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> MyRegistrations([FromQuery] string? status)
    {
        await using var conn = await db.OpenConnectionAsync();
        return Ok(
            await RegistrationsAsync(
                conn,
                "r.student_id = @me AND (@status::text IS NULL OR r.status = @status)",
                new { me = User.GetUserId(), status }
            )
        );
    }

    [HttpPost("registrations/{id:int}/cancel")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> CancelRegistration(int id)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var status = await conn.ExecuteScalarAsync<string?>(
            "SELECT status FROM course_registrations WHERE id = @id AND student_id = @me",
            new { id, me }
        );
        if (status is null)
            return NotFound();
        if (status is not ("PENDING_PAYMENT" or "REJECTED"))
            return this.Error(
                409, "Only an unpaid or rejected registration can be cancelled.",
                ErrorCodes.InvalidState
            );
        await conn.ExecuteAsync(
            "UPDATE course_registrations SET status = 'CANCELLED', updated_at = now() WHERE id = @id",
            new { id }
        );
        return Ok((await RegistrationsAsync(conn, "r.id = @id", new { id })).Single());
    }

    // ---------- Payments ----------

    /// <summary>Upload the bank slip. Amount must match; date not in the future. Works again after a rejection.</summary>
    [HttpPost("payments/{paymentId:int}/slip")]
    [Authorize(Roles = Roles.Student)]
    [EnableRateLimiting("upload")]
    public async Task<IActionResult> UploadSlip(int paymentId, [FromForm] SlipForm form)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var p = await conn.QuerySingleOrDefaultAsync<(decimal Amount, string Status, string Reference)?>(
            "SELECT amount, status, reference FROM payments WHERE id = @paymentId AND student_id = @me",
            new { paymentId, me }
        );
        if (p is null)
            return NotFound();
        if (p.Value.Status is not ("AWAITING_SLIP" or "REJECTED"))
            return this.Error(409, "A slip was already sent for this payment.", ErrorCodes.InvalidState);
        if (form.Amount != p.Value.Amount)
            return this.Error(400, $"The amount must be exactly LKR {p.Value.Amount:N2}.");
        if (form.PaymentDate.Date > DateTime.UtcNow.AddHours(6).Date)
            return this.Error(400, "The payment date cannot be in the future.");
        var file = await files.SaveAsync(form.File, FileCategory.PaymentSlip, me); // checks type, signature and size (413/415)

        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            "INSERT INTO payment_slips (payment_id, file_id) VALUES (@paymentId, @Id)",
            new { paymentId, file.Id },
            tx
        );
        await conn.ExecuteAsync(
            """
            UPDATE payments SET status = 'PENDING', payment_method = @PaymentMethod, payment_date = @date, note = @note, submitted_at = now(),
                   rejection_reason = NULL, verified_at = NULL, verified_by = NULL
            WHERE id = @paymentId
            """,
            new
            {
                paymentId,
                form.PaymentMethod,
                date = form.PaymentDate.Date,
                note = TextInput.Clean(form.Note),
            },
            tx
        );
        await conn.ExecuteAsync(
            "UPDATE course_registrations SET status = 'PAYMENT_SUBMITTED', updated_at = now() WHERE payment_id = @paymentId AND status IN ('PENDING_PAYMENT', 'REJECTED')",
            new { paymentId },
            tx
        );
        await conn.ExecuteAsync(
            "INSERT INTO payment_history (payment_id, action, by_user) VALUES (@paymentId, 'SLIP_UPLOADED', @me)",
            new { paymentId, me },
            tx
        );
        await tx.CommitAsync();
        var admins = await conn.QueryAsync<int>("SELECT id FROM users WHERE role = 'admin' AND status = 'ACTIVE'");
        await notifications.NotifyManyAsync(
            admins,
            new NotificationRequest(
                "PAYMENT", "Payment slip to check", $"Slip uploaded for {p.Value.Reference}.",
                "/admin/payments", "PAYMENT", paymentId
            )
        );
        return Ok(await PaymentAsync(paymentId, includeStudent: false));
    }

    [HttpGet("me/payments")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> MyPayments([FromQuery] string? status)
    {
        await using var conn = await db.OpenConnectionAsync();
        var ids = await conn.QueryAsync<int>(
            "SELECT id FROM payments WHERE student_id = @me AND (@status::text IS NULL OR status = @status) ORDER BY created_at DESC",
            new { me = User.GetUserId(), status }
        );
        var list = new List<object>();
        foreach (var id in ids)
            list.Add((await PaymentAsync(id, false))!);
        return Ok(list);
    }

    [HttpGet("me/payments/{id:int}")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> MyPayment(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        var mine = await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM payments WHERE id = @id AND student_id = @me)",
            new { id, me = User.GetUserId() }
        );
        return mine ? Ok(await PaymentAsync(id, false)) : NotFound();
    }

    [HttpGet("payments/{paymentId:int}/slips/{slipId:int}/download")]
    [Authorize]
    public async Task<IActionResult> DownloadSlip(int paymentId, int slipId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var row = await conn.QuerySingleOrDefaultAsync<(int FileId, int StudentId)?>(
            """
            SELECT s.file_id, p.student_id FROM payment_slips s JOIN payments p ON p.id = s.payment_id WHERE s.id = @slipId AND p.id = @paymentId
            """,
            new { slipId, paymentId }
        );
        if (row is null || !(User.GetRole() == Roles.Admin || row.Value.StudentId == User.GetUserId()))
            return NotFound();
        var opened = await files.OpenAsync(row.Value.FileId);
        return opened is null ? NotFound() : this.FileResult(opened.Value.Content, opened.Value.Info);
    }

    [HttpGet("admin/payments")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> AdminPayments(
        [FromQuery] string? status,
        [FromQuery] string? search,
        [FromQuery] PageQuery paging
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        var counts = await conn.QuerySingleAsync<(int Pending, int ApprovedToday, int Rejected, int Awaiting)>(
            """
            SELECT count(*) FILTER (WHERE status = 'PENDING')::int, count(*) FILTER (WHERE status = 'APPROVED' AND verified_at::date = now()::date)::int,
                   count(*) FILTER (WHERE status = 'REJECTED')::int, count(*) FILTER (WHERE status = 'AWAITING_SLIP')::int FROM payments
            """
        );
        const string where = """
             WHERE (@status::text IS NULL OR p.status = @status)
               AND (@search::text IS NULL OR p.reference ILIKE '%' || @search || '%' OR u.full_name ILIKE '%' || @search || '%' OR sp.student_number ILIKE '%' || @search || '%')
            """;
        var args = new
        {
            status = string.IsNullOrWhiteSpace(status) ? null : status,
            search = TextInput.Clean(search),
            paging.Limit,
            paging.Offset,
        };
        const string from =
            " FROM payments p JOIN users u ON u.id = p.student_id LEFT JOIN student_profiles sp ON sp.user_id = u.id";
        var total = await conn.ExecuteScalarAsync<int>("SELECT count(*)::int" + from + where, args);
        var ids = await conn.QueryAsync<int>(
            "SELECT p.id"
                + from
                + where
                + " ORDER BY CASE WHEN p.status = 'PENDING' THEN 0 ELSE 1 END, CASE WHEN p.status = 'PENDING' THEN p.submitted_at END ASC, p.created_at DESC LIMIT @Limit OFFSET @Offset",
            args
        );
        var items = new List<object>();
        foreach (var id in ids)
            items.Add((await PaymentAsync(id, true))!);
        return Ok(
            new
            {
                counts = new
                {
                    pending = counts.Pending, approvedToday = counts.ApprovedToday,
                    rejected = counts.Rejected, awaitingSlip = counts.Awaiting,
                },
                page = paging.ToResult(items, total),
            }
        );
    }

    [HttpGet("admin/payments/{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> AdminPayment(int id)
    {
        var payment = await PaymentAsync(id, true);
        if (payment is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var history = await conn.QueryAsync<(string Action, string By, DateTime At, string? Reason)>(
            """
            SELECT h.action, u.full_name, h.at, h.reason FROM payment_history h JOIN users u ON u.id = h.by_user WHERE h.payment_id = @id ORDER BY h.at
            """,
            new { id }
        );
        return Ok(
            new
            {
                payment,
                history = history.Select(h => new { action = h.Action, by = h.By, at = h.At, reason = h.Reason }),
            }
        );
    }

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
                UPDATE course_registrations SET status = 'ACTIVE', updated_at = now() WHERE payment_id = @id AND status = 'PAYMENT_SUBMITTED' RETURNING course_id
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
        return Ok(await PaymentAsync(id, true));
    }

    [HttpPost("admin/payments/{id:int}/reject")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Reject(int id, RejectInput input)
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
            return this.Error(409, "Only a payment waiting for checking can be rejected.", ErrorCodes.InvalidState);
        var reason = input.Reason.Trim();
        await conn.ExecuteAsync(
            "UPDATE payments SET status = 'REJECTED', verified_at = now(), verified_by = @me, rejection_reason = @reason WHERE id = @id",
            new { id, me, reason },
            tx
        );
        await conn.ExecuteAsync(
            "UPDATE course_registrations SET status = 'REJECTED', updated_at = now() WHERE payment_id = @id AND status = 'PAYMENT_SUBMITTED'",
            new { id },
            tx
        );
        await conn.ExecuteAsync(
            "INSERT INTO payment_history (payment_id, action, by_user, reason) VALUES (@id, 'REJECTED', @me, @reason)",
            new { id, me, reason },
            tx
        );
        await tx.CommitAsync();
        await activity.LogAsync(p.Value.StudentId, "PAYMENT_REJECTED", $"Payment {p.Value.Reference} rejected", me);
        await notifications.NotifyAsync(
            p.Value.StudentId,
            new NotificationRequest(
                "PAYMENT",
                "Payment not accepted",
                $"Payment {p.Value.Reference}: {reason}. You can upload a new slip.",
                "/student/payments",
                "PAYMENT",
                id,
                Email: true
            )
        );
        return Ok(await PaymentAsync(id, true));
    }

    // ---------- helpers ----------

    private static async Task<List<object>> RegistrationsAsync(NpgsqlConnection conn, string where, object args) =>
        (
            await conn.QueryAsync(
                """
                SELECT r.id, r.course_id, c.title AS course_title, r.period, r.price, r.status, r.payment_id, p.reference, r.created_at
                FROM course_registrations r JOIN courses c ON c.id = r.course_id JOIN payments p ON p.id = r.payment_id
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

    private async Task<object?> PaymentAsync(int id, bool includeStudent)
    {
        await using var conn = await db.OpenConnectionAsync();
        var p = await conn.QuerySingleOrDefaultAsync(
            """
            SELECT p.id, p.reference, p.amount, p.status, p.payment_method, p.payment_date, p.submitted_at, p.verified_at, p.rejection_reason, p.created_at,
                   v.id AS verifier_id, v.full_name AS verifier_name, u.id AS student_id, u.full_name AS student_name, sp.student_number
            FROM payments p JOIN users u ON u.id = p.student_id LEFT JOIN student_profiles sp ON sp.user_id = u.id LEFT JOIN users v ON v.id = p.verified_by
            WHERE p.id = @id
            """,
            new { id }
        );
        if (p is null)
            return null;
        var slips = await conn.QueryAsync<(int Id, string Name, DateTime At)>(
            """
            SELECT s.id, f.original_name, s.uploaded_at FROM payment_slips s JOIN stored_files f ON f.id = s.file_id WHERE s.payment_id = @id ORDER BY s.uploaded_at
            """,
            new { id }
        );
        return new
        {
            id = (int)p.id,
            reference = (string)p.reference,
            amount = (decimal)p.amount,
            currency = "LKR",
            status = (string)p.status,
            paymentMethod = (string?)p.payment_method,
            paymentDate = (DateOnly?)p.payment_date,
            submittedAt = (DateTime?)p.submitted_at,
            verifiedAt = (DateTime?)p.verified_at,
            verifiedBy = p.verifier_id is null ? null : new PersonRef((int)p.verifier_id, (string)p.verifier_name),
            rejectionReason = (string?)p.rejection_reason,
            createdAt = (DateTime)p.created_at,
            registrations = await RegistrationsAsync(conn, "r.payment_id = @id", new { id }),
            slips = slips.Select(s => new { id = s.Id, fileName = s.Name, uploadedAt = s.At }),
            student = includeStudent
                ? new
                {
                    id = (int)p.student_id, fullName = (string)p.student_name,
                    studentNumber = (string?)p.student_number,
                }
                : null,
        };
    }

    /// <summary>Reads the cart and locks it, so two clicks on "Checkout" cannot create two payments.</summary>
    private static async Task<List<CartRow>> LockCartAsync(NpgsqlConnection conn, NpgsqlTransaction tx, int me)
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
    private static Task<(int Id, string Reference)> CreatePaymentAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int me, decimal amount
    ) =>
        conn.QuerySingleAsync<(int Id, string Reference)>(
            """
            INSERT INTO payments (student_id, reference, amount)
            VALUES (@me, 'REG-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('payment_reference_seq')::text, 5, '0'), @amount)
            RETURNING id, reference
            """,
            new { me, amount },
            tx
        );

    /// <summary>One registration (waiting for payment) for one course and month.</summary>
    private static Task CreateRegistrationAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int me, int paymentId, CartRow item
    ) =>
        conn.ExecuteAsync(
            """
            INSERT INTO course_registrations (student_id, course_id, course_pricing_id, period, price, payment_id)
            VALUES (@me, @CourseId, @PricingId, @Period, @Price, @paymentId)
            """,
            new { me, item.CourseId, item.PricingId, item.Period, item.Price, paymentId },
            tx
        );
}
