using System.Text.RegularExpressions;
using Dapper;
using LearnX.Api.Common.Email;
using LearnX.Api.Common.Notifications;
using Npgsql;

namespace LearnX.Api.Modules.Engagement;

public sealed record BankInstructionsDto(
    string BankName,
    string AccountName,
    string AccountNumber,
    string Branch,
    string ReferenceFormat,
    string Notes);

public sealed record CatalogCourseDto(
    int Id,
    string CourseCode,
    string Title,
    string? Description,
    string SubjectName,
    string LecturerName,
    string? Semester,
    string? AcademicYear,
    decimal PriceLkr,
    string Status,
    int? EnrollmentId,
    string? EnrollmentStatus);

public sealed record StudentEnrollmentDto(
    int Id,
    int CourseId,
    string CourseCode,
    string Title,
    string SubjectName,
    string LecturerName,
    decimal PriceLkr,
    string Status,
    DateTime EnrolledAt,
    long? LatestPaymentId,
    string? LatestPaymentStatus);

public sealed record PaymentCourseItemDto(
    int EnrollmentId,
    int CourseId,
    string CourseCode,
    string Title,
    decimal AmountLkr);

public sealed record PaymentSubmissionDto(
    long Id,
    int StudentId,
    string StudentName,
    string StudentEmail,
    decimal TotalAmountLkr,
    string? PaymentReference,
    string SlipFileName,
    string SlipContentType,
    long SlipSizeBytes,
    string Status,
    string? VerificationNotes,
    string? RejectionReason,
    string? ReviewedByName,
    DateTime? ReviewedAt,
    long? ResubmittedFromId,
    DateTime CreatedAt,
    IReadOnlyList<PaymentCourseItemDto> Courses);

public sealed record AdminCourseDto(
    int Id,
    string CourseCode,
    string Title,
    string SubjectName,
    string LecturerName,
    decimal PriceLkr,
    string Status,
    int ActiveEnrollments);

public sealed record AdminEnrollmentDto(
    int Id,
    int StudentId,
    string StudentName,
    string StudentEmail,
    int CourseId,
    string CourseCode,
    string CourseTitle,
    string Status,
    DateTime EnrolledAt);

public sealed class SlipValidationException(string message) : Exception(message);

public sealed class PaymentsService(
    NpgsqlDataSource db,
    IWebHostEnvironment env,
    IConfiguration config,
    INotificationService notifications,
    IEmailSender email,
    IGamificationService gamification)
{
    public const long MaxSlipBytes = 5 * 1024 * 1024;
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".webp", ".pdf"
    };
    private static readonly HashSet<string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg", "image/png", "image/webp", "application/pdf"
    };

    public string GetSlipDirectory()
    {
        var configured = config["PAYMENT_SLIPS_PATH"];
        var dir = string.IsNullOrWhiteSpace(configured)
            ? Path.Combine(env.ContentRootPath, "App_Data", "payment-slips")
            : configured;
        Directory.CreateDirectory(dir);
        return dir;
    }

    public BankInstructionsDto GetBankInstructions() => new(
        BankName: config["BANK_NAME"] ?? "Bank of Ceylon",
        AccountName: config["BANK_ACCOUNT_NAME"] ?? "LearnX Education (Pvt) Ltd",
        AccountNumber: config["BANK_ACCOUNT_NUMBER"] ?? "0084-5120-9931",
        Branch: config["BANK_BRANCH"] ?? "Colombo Main Branch",
        ReferenceFormat: "Include your Student ID or Course Code(s) in the transfer reference.",
        Notes: "Upload a clear photo, screenshot, or PDF of your bank transfer slip (max 5 MB). Enrolment activates once verified.");

    public async Task<(string StorageKey, string SafeName, string ContentType, long SizeBytes)> SaveSlipAsync(IFormFile? file, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
            throw new SlipValidationException("Please attach a payment slip (JPG, PNG, WEBP, or PDF).");
        if (file.Length > MaxSlipBytes)
            throw new SlipValidationException("Payment slip must be 5 MB or smaller.");

        var ext = Path.GetExtension(file.FileName);
        if (string.IsNullOrEmpty(ext) || !AllowedExtensions.Contains(ext))
            throw new SlipValidationException("Unsupported file type. Only JPG, PNG, WEBP, and PDF files are allowed.");

        if (string.IsNullOrWhiteSpace(file.ContentType) || !AllowedContentTypes.Contains(file.ContentType))
            throw new SlipValidationException("Unsupported file content type. Only image or PDF slips are allowed.");

        await using var input = file.OpenReadStream();
        var header = new byte[12];
        var read = await input.ReadAsync(header.AsMemory(0, header.Length), ct);
        if (!MatchesMagicBytes(ext, header.AsSpan(0, read)))
            throw new SlipValidationException("The uploaded file does not match a valid image or PDF format.");

        input.Position = 0;
        var storageKey = $"{Guid.NewGuid():N}{ext.ToLowerInvariant()}";
        var fullPath = Path.Combine(GetSlipDirectory(), storageKey);
        await using (var output = File.Create(fullPath))
        {
            await input.CopyToAsync(output, ct);
        }

        var safeName = Regex.Replace(Path.GetFileName(file.FileName), @"[^\w.\- ]+", "_");
        if (string.IsNullOrWhiteSpace(safeName)) safeName = $"slip{ext.ToLowerInvariant()}";

        return (storageKey, safeName, file.ContentType, file.Length);
    }

    public void DeleteSlipIfExists(string storageKey)
    {
        var path = Path.Combine(GetSlipDirectory(), Path.GetFileName(storageKey));
        if (File.Exists(path)) File.Delete(path);
    }

    private static bool MatchesMagicBytes(string ext, ReadOnlySpan<byte> header)
    {
        if (ext.Equals(".pdf", StringComparison.OrdinalIgnoreCase))
            return header.Length >= 4 && header[0] == 0x25 && header[1] == 0x50 && header[2] == 0x44 && header[3] == 0x46; // %PDF
        if (ext.Equals(".png", StringComparison.OrdinalIgnoreCase))
            return header.Length >= 4 && header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47;
        if (ext.Equals(".jpg", StringComparison.OrdinalIgnoreCase) || ext.Equals(".jpeg", StringComparison.OrdinalIgnoreCase))
            return header.Length >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF;
        if (ext.Equals(".webp", StringComparison.OrdinalIgnoreCase))
            return header.Length >= 12 && header[0] == 0x52 && header[1] == 0x49 && header[2] == 0x46 && header[3] == 0x46
                && header[8] == 0x57 && header[9] == 0x45 && header[10] == 0x42 && header[11] == 0x50;
        return false;
    }

    public async Task<IReadOnlyList<PaymentSubmissionDto>> LoadSubmissionsAsync(string whereSql, object param)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = (await conn.QueryAsync<SubmissionRow>($"""
            SELECT ps.id, ps.student_id, stu.full_name AS student_name, stu.email AS student_email,
                   ps.total_amount_lkr, ps.payment_reference, ps.slip_file_name, ps.slip_content_type,
                   ps.slip_size_bytes, ps.status, ps.verification_notes, ps.rejection_reason,
                   rev.full_name AS reviewed_by_name, ps.reviewed_at, ps.resubmitted_from_id, ps.created_at
            FROM payment_submissions ps
            JOIN users stu ON stu.id = ps.student_id
            LEFT JOIN users rev ON rev.id = ps.reviewed_by
            {whereSql}
            ORDER BY ps.created_at DESC, ps.id DESC
            LIMIT 100
            """, param)).ToList();

        if (rows.Count == 0) return [];

        var ids = rows.Select(r => r.Id).ToArray();
        var items = (await conn.QueryAsync<ItemRow>("""
            SELECT psi.payment_id, psi.enrollment_id, psi.course_id, c.course_code, c.title, psi.amount_lkr
            FROM payment_submission_items psi
            JOIN courses c ON c.id = psi.course_id
            WHERE psi.payment_id = ANY(@ids)
            ORDER BY c.course_code
            """, new { ids })).GroupBy(i => i.PaymentId).ToDictionary(
                g => g.Key,
                g => (IReadOnlyList<PaymentCourseItemDto>)g.Select(x =>
                    new PaymentCourseItemDto(x.EnrollmentId, x.CourseId, x.CourseCode, x.Title, x.AmountLkr)).ToList());

        return rows.Select(r => new PaymentSubmissionDto(
            r.Id, r.StudentId, r.StudentName, r.StudentEmail, r.TotalAmountLkr, r.PaymentReference,
            r.SlipFileName, r.SlipContentType, r.SlipSizeBytes, r.Status, r.VerificationNotes,
            r.RejectionReason, r.ReviewedByName, r.ReviewedAt, r.ResubmittedFromId, r.CreatedAt,
            items.GetValueOrDefault(r.Id, []))).ToList();
    }

    public async Task NotifyStudentApprovedAsync(int studentId, string studentEmail, string studentName, long paymentId, IReadOnlyList<int> enrollmentIds)
    {
        foreach (var eid in enrollmentIds)
        {
            await gamification.AwardXpAsync(studentId, 50, "Course registration approved", "ENROLLMENT", $"enroll:{eid}");
        }

        await notifications.NotifyAsync(
            studentId,
            "Payment approved",
            $"Your payment #{paymentId} has been verified and your course enrolment is now active.",
            "/courses");

        await email.SendAsync(
            studentEmail,
            "LearnX: Payment approved & course activated",
            $"Hi {studentName},\n\nYour payment submission (#{paymentId}) has been approved. Your registered course(s) are now active under My Courses.\n\nThank you,\nLearnX Team");
    }

    public async Task NotifyStudentRejectedAsync(int studentId, string studentEmail, string studentName, long paymentId, string reason)
    {
        await notifications.NotifyAsync(
            studentId,
            "Payment rejected",
            $"Your payment #{paymentId} was rejected: {reason}. Please resubmit a valid slip.",
            "/student/register-courses");

        await email.SendAsync(
            studentEmail,
            "LearnX: Payment submission rejected",
            $"Hi {studentName},\n\nYour payment submission (#{paymentId}) was rejected for the following reason:\n{reason}\n\nPlease sign in and resubmit your payment slip under Course Registration.\n\nThank you,\nLearnX Team");
    }

    private sealed class SubmissionRow
    {
        public long Id { get; init; }
        public int StudentId { get; init; }
        public string StudentName { get; init; } = "";
        public string StudentEmail { get; init; } = "";
        public decimal TotalAmountLkr { get; init; }
        public string? PaymentReference { get; init; }
        public string SlipFileName { get; init; } = "";
        public string SlipContentType { get; init; } = "";
        public long SlipSizeBytes { get; init; }
        public string Status { get; init; } = "";
        public string? VerificationNotes { get; init; }
        public string? RejectionReason { get; init; }
        public string? ReviewedByName { get; init; }
        public DateTime? ReviewedAt { get; init; }
        public long? ResubmittedFromId { get; init; }
        public DateTime CreatedAt { get; init; }
    }

    private sealed class ItemRow
    {
        public long PaymentId { get; init; }
        public int EnrollmentId { get; init; }
        public int CourseId { get; init; }
        public string CourseCode { get; init; } = "";
        public string Title { get; init; } = "";
        public decimal AmountLkr { get; init; }
    }
}
