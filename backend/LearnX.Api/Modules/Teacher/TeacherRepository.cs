using LearnX.Api.Common;
using Npgsql;

namespace LearnX.Api.Modules.Teacher;

public class TeacherRepository(NpgsqlDataSource db)
{
    private const string CountsSql = """
        SELECT
            (SELECT count(*) FROM courses WHERE teacher_id = $1::int),
            (SELECT count(DISTINCT e.student_id) FROM course_enrolments e JOIN courses c ON c.id = e.course_id
              WHERE c.teacher_id = $1::int AND e.status = 'approved'),
            (SELECT count(*) FROM course_enrolments e JOIN courses c ON c.id = e.course_id
              WHERE c.teacher_id = $1::int AND e.status = 'pending')
        """;

    private const string CoursesSql = """
        SELECT c.id, c.title, c.subject, c.level, c.status, c.price,
               count(e.id) FILTER (WHERE e.status = 'approved'),
               count(e.id) FILTER (WHERE e.status = 'pending')
        FROM courses c LEFT JOIN course_enrolments e ON e.course_id = c.id
        WHERE c.teacher_id = $1::int
        GROUP BY c.id ORDER BY c.id
        """;

    private const string StudentsSql = """
        SELECT u.id, u.full_name, u.email, string_agg(c.title, ', ' ORDER BY c.title), min(e.created_at)
        FROM course_enrolments e
        JOIN courses c ON c.id = e.course_id
        JOIN users u ON u.id = e.student_id
        WHERE c.teacher_id = $1::int AND e.status = 'approved'
        GROUP BY u.id, u.full_name, u.email
        ORDER BY u.full_name
        """;

    private const string PendingRequestsSql = """
        SELECT e.id, u.full_name, u.email, c.id, c.title, e.created_at
        FROM course_enrolments e
        JOIN courses c ON c.id = e.course_id
        JOIN users u ON u.id = e.student_id
        WHERE c.teacher_id = $1::int AND e.status = 'pending'
        ORDER BY e.created_at
        """;

    private const string ActivitiesSql = """
        SELECT u.full_name || CASE e.status
                   WHEN 'pending' THEN ' asked to join '
                   WHEN 'approved' THEN ' was approved for '
                   ELSE ' was declined for ' END || c.title,
               e.updated_at
        FROM course_enrolments e
        JOIN courses c ON c.id = e.course_id
        JOIN users u ON u.id = e.student_id
        WHERE c.teacher_id = $1::int
        ORDER BY e.updated_at DESC LIMIT 8
        """;

    // Only the teacher who owns the course can decide, and only while the request is pending.
    private const string DecideSql = """
        UPDATE course_enrolments e SET status = $3::text
          FROM courses c
         WHERE e.id = $1::int AND c.id = e.course_id AND c.teacher_id = $2::int AND e.status = 'pending'
        """;

    public Task<List<TeacherCourse>> ListCoursesAsync(int teacherId) =>
        db.QueryAsync(CoursesSql, r => new TeacherCourse(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetString(4), r.GetDecimal(5), r.GetInt64(6), r.GetInt64(7)), teacherId);

    public Task<List<TeacherStudent>> ListStudentsAsync(int teacherId) =>
        db.QueryAsync(StudentsSql, r => new TeacherStudent(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetTime(4)), teacherId);

    public Task<List<EnrolmentRequest>> ListPendingRequestsAsync(int teacherId) =>
        db.QueryAsync(PendingRequestsSql, r => new EnrolmentRequest(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetInt32(3), r.GetString(4), r.GetTime(5)), teacherId);

    public async Task<TeacherDashboard> GetDashboardAsync(int teacherId)
    {
        var counts = (await db.QuerySingleAsync(CountsSql, r => (Courses: r.GetInt64(0), Students: r.GetInt64(1), Pending: r.GetInt64(2)), teacherId));
        var courses = await ListCoursesAsync(teacherId);
        var activities = await db.QueryAsync(ActivitiesSql, r => new TeacherActivity(r.GetString(0), r.GetTime(1)), teacherId);
        return new TeacherDashboard(counts.Courses, counts.Students, counts.Pending, courses, activities);
    }

    /// <summary>Returns false when the request is not pending or the course belongs to another teacher.</summary>
    public async Task<bool> DecideAsync(int requestId, int teacherId, bool approve) =>
        await db.ExecuteAsync(DecideSql, requestId, teacherId, approve ? "approved" : "rejected") > 0;
}
