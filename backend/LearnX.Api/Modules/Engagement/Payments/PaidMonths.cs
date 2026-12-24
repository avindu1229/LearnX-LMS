using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Opens the months of an approved payment. Other months of the course stay closed.</summary>
public sealed class PaidMonths(IMonthAccessService monthAccess)
{
    /// <summary>Makes the registrations ACTIVE and opens their month in every class of the course. Gives back how many.</summary>
    public async Task<int> OpenAsync(NpgsqlConnection conn, NpgsqlTransaction tx, int paymentId, int studentId)
    {
        var count = await conn.ExecuteAsync(
            """
            UPDATE course_registrations SET status = 'ACTIVE', updated_at = now()
            WHERE payment_id = @paymentId AND status IN ('PENDING_PAYMENT', 'PAYMENT_SUBMITTED')
            """,
            new { paymentId },
            tx
        );
        var months = await conn.QueryAsync<(int PackageId, string Period)>(
            """
            SELECT k.id, r.period FROM course_registrations r
            JOIN course_packages k ON k.course_id = r.course_id
            WHERE r.payment_id = @paymentId AND r.status = 'ACTIVE'
            """,
            new { paymentId },
            tx
        );
        foreach (var (packageId, period) in months)
            await monthAccess.OpenAsync(conn, tx, studentId, packageId, period, "PAYMENT");
        return count;
    }
}
