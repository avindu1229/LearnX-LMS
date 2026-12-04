using LearnX.Api.Common;
using Npgsql;

namespace LearnX.Api.Modules.Admin;

/// <summary>SQL for the admin dashboard, user lists and teacher approvals.</summary>
public class AdminRepository(NpgsqlDataSource db)
{
    private const string CountsSql = """
        SELECT
            (SELECT count(*) FROM users WHERE role_id = 1),
            (SELECT count(*) FROM users WHERE role_id = 2 AND status = 'active'),
            (SELECT count(*) FROM courses),
            (SELECT count(*) FROM teacher_approval_requests WHERE status = 'pending'),
            (SELECT COALESCE(sum(price_at_enrolment), 0) FROM course_enrolments
               WHERE status = 'approved' AND date_trunc('month', created_at) = date_trunc('month', now())),
            (SELECT count(*) FROM course_enrolments WHERE status = 'approved'),
            (SELECT count(*) FROM users WHERE role_id = 2 AND status = 'pending'),
            (SELECT count(*) FROM users WHERE role_id = 2 AND status = 'rejected'),
            (SELECT count(*) FROM users WHERE role_id = 3)
        """;

    private const string RevenueByMonthSql = """
        SELECT to_char(m, 'Mon YYYY'), COALESCE(sum(e.price_at_enrolment), 0)
        FROM generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') AS m
        LEFT JOIN course_enrolments e ON e.status = 'approved' AND date_trunc('month', e.created_at) = m
        GROUP BY m ORDER BY m
        """;

    private const string RecentActivitiesSql = """
        SELECT kind, text, happened_at FROM (
            SELECT 'registration' AS kind, u.full_name || ' joined as ' || r.name AS text, u.created_at AS happened_at
              FROM users u JOIN roles r ON r.id = u.role_id
            UNION ALL
            SELECT 'approval', u.full_name || ' (teacher) was ' || a.status, a.reviewed_at
              FROM teacher_approval_requests a JOIN users u ON u.id = a.teacher_id WHERE a.status <> 'pending'
            UNION ALL
            SELECT 'enrolment', s.full_name || ' asked to join ' || c.title, e.created_at
              FROM course_enrolments e JOIN users s ON s.id = e.student_id JOIN courses c ON c.id = e.course_id
        ) activity
        ORDER BY happened_at DESC LIMIT 8
        """;

    private const string StudentsSql = """
        SELECT u.id, u.full_name, u.email, s.phone, u.created_at,
               (SELECT count(*) FROM course_enrolments e WHERE e.student_id = u.id AND e.status = 'approved')
        FROM users u JOIN students s ON s.user_id = u.id
        ORDER BY u.created_at DESC
        """;

    private const string TeachersSql = """
        SELECT u.id, u.full_name, u.email, u.status, t.subject, t.qualification, u.created_at,
               (SELECT count(*) FROM courses c WHERE c.teacher_id = u.id)
        FROM users u JOIN teachers t ON t.user_id = u.id
        ORDER BY u.created_at DESC
        """;

    private const string ApprovalsSql = """
        SELECT a.id, a.teacher_id, u.full_name, u.email, t.subject, t.qualification, a.status,
               a.created_at, a.reviewed_at, reviewer.full_name, a.review_note
        FROM teacher_approval_requests a
        JOIN users u ON u.id = a.teacher_id
        JOIN teachers t ON t.user_id = a.teacher_id
        LEFT JOIN users reviewer ON reviewer.id = a.reviewed_by
        WHERE $1::text = 'all' OR a.status = $1::text
        ORDER BY a.created_at DESC
        """;

    // Updates the request and the teacher's account status together, in one statement.
    private const string ReviewSql = """
        WITH req AS (
            UPDATE teacher_approval_requests
               SET status = $2::text, reviewed_by = $3::int, reviewed_at = now(), review_note = $4::text
             WHERE id = $1::int AND status = 'pending'
            RETURNING teacher_id
        )
        UPDATE users SET status = CASE WHEN $2::text = 'approved' THEN 'active' ELSE 'rejected' END
         WHERE id IN (SELECT teacher_id FROM req)
        """;

    public async Task<AdminStats> GetStatsAsync()
    {
        var c = (await db.QuerySingleAsync(CountsSql, r => new
        {
            Students = r.GetInt64(0), Teachers = r.GetInt64(1), Courses = r.GetInt64(2), Pending = r.GetInt64(3),
            Revenue = r.GetDecimal(4), Enrolments = r.GetInt64(5), PendingTeachers = r.GetInt64(6),
            RejectedTeachers = r.GetInt64(7), Admins = r.GetInt64(8),
        }))!;
        var revenue = await db.QueryAsync(RevenueByMonthSql, r => new MonthRevenue(r.GetString(0), r.GetDecimal(1)));
        var activities = await db.QueryAsync(RecentActivitiesSql, r => new ActivityItem(r.GetString(0), r.GetString(1), r.GetTime(2)));

        return new AdminStats(
            c.Students, c.Teachers, c.Courses, c.Pending, c.Revenue, c.Enrolments, revenue, activities,
            new UserBreakdown(c.Students, c.Teachers, c.PendingTeachers, c.RejectedTeachers, c.Admins));
    }

    public Task<List<StudentRow>> ListStudentsAsync() =>
        db.QueryAsync(StudentsSql, r => new StudentRow(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetStringOrNull(3), r.GetTime(4), r.GetInt64(5)));

    public Task<List<TeacherRow>> ListTeachersAsync() =>
        db.QueryAsync(TeachersSql, r => new TeacherRow(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetStringOrNull(4), r.GetStringOrNull(5), r.GetTime(6), r.GetInt64(7)));

    /// <param name="status">pending, approved, rejected or all</param>
    public Task<List<ApprovalRow>> ListApprovalsAsync(string status) =>
        db.QueryAsync(ApprovalsSql, r => new ApprovalRow(
            r.GetInt32(0), r.GetInt32(1), r.GetString(2), r.GetString(3), r.GetStringOrNull(4), r.GetStringOrNull(5),
            r.GetString(6), r.GetTime(7), r.GetTimeOrNull(8), r.GetStringOrNull(9), r.GetStringOrNull(10)), status);

    /// <summary>Returns false when the request does not exist or was already reviewed.</summary>
    public async Task<bool> ReviewAsync(int requestId, bool approve, int adminId, string? note) =>
        await db.ExecuteAsync(ReviewSql, requestId, approve ? "approved" : "rejected", adminId, note) > 0;
}
