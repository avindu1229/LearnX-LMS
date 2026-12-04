using Dapper;
using Npgsql;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Ownership checks shared by every module (owner: M2). A role check alone is not enough:
/// a lecturer may only touch THEIR courses, a student only courses they are enrolled in.
///
///     if (!await access.IsCourseLecturerAsync(courseId, User.GetUserId())) return Forbid();
/// </summary>
public sealed class CourseAccess(NpgsqlDataSource db)
{
    public async Task<bool> IsCourseLecturerAsync(int courseId, int lecturerId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM courses WHERE id = @courseId AND lecturer_id = @lecturerId)", new { courseId, lecturerId });
    }

    public async Task<bool> IsEnrolledAsync(int courseId, int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM enrollments WHERE course_id = @courseId AND student_id = @studentId AND status = 'ACTIVE')",
            new { courseId, studentId });
    }
}
