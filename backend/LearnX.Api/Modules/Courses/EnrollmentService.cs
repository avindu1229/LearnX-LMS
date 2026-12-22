using System.Data.Common;
using Dapper;
using Npgsql;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Puts students into courses (owner: M2). M5 calls ActivateAsync(studentId, courseId, "PAYMENT")
/// after a payment is approved; the admin screen uses source "ADMIN".
/// </summary>
public interface IEnrollmentService
{
    /// <summary>Adds the student, or turns a PENDING/CANCELLED enrolment back to ACTIVE. source: ADMIN, PAYMENT or SEED.</summary>
    Task ActivateAsync(int studentId, int courseId, string source);

    /// <summary>Same, inside the caller's open transaction (M5 payment approval), so both succeed or both fail.</summary>
    Task ActivateAsync(DbConnection conn, DbTransaction tx, int studentId, int courseId, string source);
    Task CancelAsync(int studentId, int courseId);
    Task<IReadOnlyList<int>> ActiveStudentIdsAsync(int courseId);
}

public sealed class EnrollmentService(NpgsqlDataSource db) : IEnrollmentService
{
    public static readonly string[] Sources = ["ADMIN", "PAYMENT", "SEED"];

    private const string ActivateSql = """
        INSERT INTO enrollments (student_id, course_id, status, source)
        VALUES (@studentId, @courseId, 'ACTIVE', @source)
        ON CONFLICT (student_id, course_id) DO UPDATE
            SET status = 'ACTIVE', source = EXCLUDED.source,
                enrolled_at = CASE WHEN enrollments.status = 'ACTIVE' THEN enrollments.enrolled_at ELSE now() END
        """;

    public async Task ActivateAsync(int studentId, int courseId, string source)
    {
        CheckSource(source);
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            ActivateSql,
            new { studentId, courseId, source }
        );
    }

    public async Task ActivateAsync(DbConnection conn, DbTransaction tx, int studentId, int courseId, string source)
    {
        CheckSource(source);
        await conn.ExecuteAsync(
            ActivateSql,
            new { studentId, courseId, source },
            tx
        );
    }

    public async Task CancelAsync(int studentId, int courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE enrollments SET status = 'CANCELLED' WHERE student_id = @studentId AND course_id = @courseId",
            new { studentId, courseId }
        );
    }

    public async Task<IReadOnlyList<int>> ActiveStudentIdsAsync(int courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<int>(
                "SELECT student_id FROM enrollments WHERE course_id = @courseId AND status = 'ACTIVE' ORDER BY student_id",
                new { courseId }
            )
        ).AsList();
    }

    private static void CheckSource(string source)
    {
        if (!Sources.Contains(source))
            throw new ArgumentException($"Unknown enrolment source '{source}'.", nameof(source));
    }
}
