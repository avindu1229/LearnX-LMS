using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Reads one payment with its courses and slips.</summary>
public sealed class PaymentReader(NpgsqlDataSource db)
{
    /// <summary>One payment with everything the page shows.</summary>
    public async Task<object?> PaymentAsync(int id, bool includeStudent)
    {
        await using var conn = await db.OpenConnectionAsync();
        var p = await conn.QuerySingleOrDefaultAsync(
            """
            SELECT p.id, p.reference, p.amount, p.status, p.payment_method, p.payment_date, p.submitted_at, p.slip_channel,
                p.verified_at, p.rejection_reason, p.created_at, v.id AS verifier_id,
                v.full_name AS verifier_name, u.id AS student_id, u.full_name AS student_name, sp.student_number, u.phone
            FROM payments p JOIN users u ON u.id = p.student_id
            LEFT JOIN student_profiles sp ON sp.user_id = u.id LEFT JOIN users v ON v.id = p.verified_by
            WHERE p.id = @id
            """,
            new { id }
        );
        if (p is null)
            return null;
        var slips = await conn.QueryAsync<(int Id, string Name, DateTime At)>(
            """
            SELECT s.id, f.original_name, s.uploaded_at FROM payment_slips s
            JOIN stored_files f ON f.id = s.file_id WHERE s.payment_id = @id ORDER BY s.uploaded_at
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
            slipChannel = (string?)p.slip_channel,
            submittedAt = (DateTime?)p.submitted_at,
            verifiedAt = (DateTime?)p.verified_at,
            verifiedBy = p.verifier_id is null ? null : new PersonRef((int)p.verifier_id, (string)p.verifier_name),
            rejectionReason = (string?)p.rejection_reason,
            createdAt = (DateTime)p.created_at,
            registrations = await RegistrationReader.RegistrationsAsync(conn, "r.payment_id = @id", new { id }),
            slips = slips.Select(s => new { id = s.Id, fileName = s.Name, uploadedAt = s.At }),
            student = includeStudent
                ? new
                {
                    id = (int)p.student_id, fullName = (string)p.student_name,
                    studentNumber = (string?)p.student_number,
                    whatsapp = WhatsAppNumber.Clean((string?)p.phone),
                }
                : null,
        };
    }
}
