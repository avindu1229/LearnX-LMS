using System.Data.Common;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Opens one month of one package for a student (owner: M2).
/// M5 can call it when a payment is approved, inside the same transaction as the payment.
/// </summary>
public interface IMonthAccessService
{
    /// <summary>Opens the month. Opening it twice changes nothing. source: ADMIN, PAYMENT or SEED.</summary>
    Task OpenAsync(DbConnection conn, DbTransaction tx, int studentId, int packageId, string period, string source);
}

/// <summary>Saves opened months in month_access, and puts the student in the course.</summary>
public sealed class MonthAccessService : IMonthAccessService
{
    /// <summary>
    /// A new student gets only the paid months (full_access = false).
    /// A student who already has the whole course keeps it.
    /// </summary>
    private const string JoinCourseSql = """
        INSERT INTO enrollments (student_id, course_id, status, source, full_access)
        SELECT @studentId, course_id, 'ACTIVE', @source, false FROM course_packages WHERE id = @packageId
        ON CONFLICT (student_id, course_id) DO UPDATE
            SET full_access = enrollments.status = 'ACTIVE' AND enrollments.full_access,
                status = 'ACTIVE'
        """;

    /// <summary>Remembers the month.</summary>
    private const string OpenMonthSql = """
        INSERT INTO month_access (student_id, package_id, period, source)
        VALUES (@studentId, @packageId, @period, @source)
        ON CONFLICT (student_id, package_id, period) DO NOTHING
        """;

    public async Task OpenAsync(
        DbConnection conn, DbTransaction tx, int studentId, int packageId, string period, string source
    )
    {
        var values = new { studentId, packageId, period, source };
        await conn.ExecuteAsync(JoinCourseSql, values, tx);
        await conn.ExecuteAsync(OpenMonthSql, values, tx);
    }
}
