using LearnX.Api.Common;
using Npgsql;

namespace LearnX.Api.Modules.Student;

public class StudentRepository(NpgsqlDataSource db)
{
    private const string CountsSql = """
        SELECT
            (SELECT count(*) FROM course_enrolments WHERE student_id = $1::int AND status = 'approved'),
            (SELECT count(*) FROM course_enrolments WHERE student_id = $1::int AND status = 'pending'),
            (SELECT count(*) FROM courses c WHERE c.status = 'published'
               AND NOT EXISTS (SELECT 1 FROM course_enrolments e WHERE e.course_id = c.id AND e.student_id = $1::int))
        """;

    // Published courses, each with this student's enrolment status (null if none).
    private const string CoursesSql = """
        SELECT c.id, c.title, c.subject, c.level, c.description, c.price, t.full_name, e.status
        FROM courses c
        JOIN users t ON t.id = c.teacher_id
        LEFT JOIN course_enrolments e ON e.course_id = c.id AND e.student_id = $1::int
        WHERE c.status = 'published'
        ORDER BY c.title
        """;

    private const string EnrolSql = """
        INSERT INTO course_enrolments (course_id, student_id, price_at_enrolment)
        SELECT c.id, $2::int, c.price FROM courses c WHERE c.id = $1::int AND c.status = 'published'
        ON CONFLICT (course_id, student_id) DO NOTHING
        """;

    private const string IsPublishedSql = "SELECT count(*) FROM courses WHERE id = $1::int AND status = 'published'";

    public Task<List<StudentCourse>> ListCoursesAsync(int studentId) =>
        db.QueryAsync(CoursesSql, r => new StudentCourse(
            r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetString(4), r.GetDecimal(5), r.GetString(6), r.GetStringOrNull(7)), studentId);

    public async Task<StudentDashboard> GetDashboardAsync(int studentId)
    {
        var counts = await db.QuerySingleAsync(CountsSql, r => (Enrolled: r.GetInt64(0), Pending: r.GetInt64(1), Available: r.GetInt64(2)), studentId);
        var enrolled = (await ListCoursesAsync(studentId)).Where(c => c.MyStatus == "approved").ToList();
        return new StudentDashboard(counts.Enrolled, counts.Pending, counts.Available, enrolled);
    }

    public enum EnrolResult { Requested, AlreadyRequested, CourseNotFound }

    public async Task<EnrolResult> RequestEnrolmentAsync(int courseId, int studentId)
    {
        if (await db.CountAsync(IsPublishedSql, courseId) == 0)
        {
            return EnrolResult.CourseNotFound;
        }
        return await db.ExecuteAsync(EnrolSql, courseId, studentId) > 0 ? EnrolResult.Requested : EnrolResult.AlreadyRequested;
    }
}
