using System.Data.Common;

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

    /// <summary>Takes the student out of the course.</summary>
    Task CancelAsync(int studentId, int courseId);

    /// <summary>The ids of all students who are in the course now.</summary>
    Task<IReadOnlyList<int>> ActiveStudentIdsAsync(int courseId);
}

/// <summary>Saves enrolments in the enrollments table.</summary>
public sealed class EnrollmentService(NpgsqlDataSource db) : IEnrollmentService
{
    /// <summary>The ways a student can get into a course.</summary>
    public static readonly string[] Sources = ["ADMIN", "PAYMENT", "SEED"];

    /// <summary>Adds the student to the WHOLE course, or switches an old enrolment on again. For one month: MonthAccessService.</summary>
    private const string ActivateSql = """
        INSERT INTO enrollments (student_id, course_id, status, source)
        VALUES (@studentId, @courseId, 'ACTIVE', @source)
        ON CONFLICT (student_id, course_id) DO UPDATE
            SET status = 'ACTIVE', full_access = true, source = EXCLUDED.source,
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
            """
            UPDATE enrollments SET status = 'CANCELLED' WHERE student_id = @studentId AND course_id = @courseId
            """,
            new { studentId, courseId }
        );
    }

    public async Task<IReadOnlyList<int>> ActiveStudentIdsAsync(int courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<int>(
                """
                SELECT student_id FROM enrollments WHERE course_id = @courseId AND status = 'ACTIVE'
                ORDER BY student_id
                """,
                new { courseId }
            )
        ).AsList();
    }

    /// <summary>Stops with an error when the source is not on the list.</summary>
    private static void CheckSource(string source)
    {
        if (!Sources.Contains(source))
            throw new ArgumentException($"Unknown enrolment source '{source}'.", nameof(source));
    }
}
