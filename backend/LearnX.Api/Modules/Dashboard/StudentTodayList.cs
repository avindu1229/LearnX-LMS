namespace LearnX.Api.Modules.Dashboard;

/// <summary>The "Today" list of a student: exams of the next 7 days and today's study plan tasks.</summary>
public sealed class StudentTodayList(NpgsqlDataSource db)
{
    /// <summary>Exams first, then study tasks.</summary>
    public async Task<IEnumerable<TodayItem>> LoadAsync(int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        var exams = await ExamsAsync(conn, me);
        return exams.Concat(await StudyTasksAsync(conn, me));
    }

    /// <summary>At most 4 exams that are open now or start in the next 7 days.</summary>
    private static async Task<IEnumerable<TodayItem>> ExamsAsync(NpgsqlConnection conn, int me)
    {
        var exams = await conn.QueryAsync<(
            int Id, string Title, string Course, DateTime Starts, DateTime Ends, bool Done
        )>(
            """
            SELECT u.exam_id, u.title, c.title, u.starts_at, u.ends_at,
                   EXISTS (SELECT 1 FROM exam_attempts a WHERE a.exam_id = u.exam_id AND a.student_id = @me
                       AND a.status <> 'IN_PROGRESS')
            FROM v_upcoming_exams u JOIN courses c ON c.id = u.course_id
            JOIN enrollments e ON e.course_id = u.course_id AND e.student_id = @me AND e.status = 'ACTIVE'
            WHERE u.starts_at < now() + interval '7 days' ORDER BY u.starts_at LIMIT 4
            """,
            new { me }
        );
        return exams.Select(e => new TodayItem(
            e.Starts,
            e.Title,
            $"{e.Course} · exam",
            "exam",
            ExamState(e.Starts, e.Ends, e.Done),
            "/student/exams"
        ));
    }

    /// <summary>Is the exam finished by this student, open now, or later?</summary>
    private static string ExamState(DateTime starts, DateTime ends, bool done)
    {
        if (done)
            return "done";
        var now = DateTime.UtcNow;
        return starts <= now && ends > now ? "now" : "later";
    }

    /// <summary>At most 4 tasks that the study plan has for today.</summary>
    private static async Task<IEnumerable<TodayItem>> StudyTasksAsync(NpgsqlConnection conn, int me)
    {
        var tasks = await conn.QueryAsync<(
            int Id, string Activity, string Type, int Minutes, string Status, string? Link
        )>(
            $"""
            SELECT i.id, i.activity, i.activity_type, i.duration_minutes, i.status, i.link
            FROM study_plan_items i JOIN study_plans s ON s.id = i.plan_id
            WHERE s.student_id = @me AND s.status = 'ACTIVE' AND i.item_date = {SriLankaTime.Today}
              AND i.activity_type <> 'REST'
            ORDER BY i.id LIMIT 4
            """,
            new { me }
        );
        return tasks.Select(t => new TodayItem(
            null,
            t.Activity,
            $"Study plan · {t.Minutes} min",
            t.Type == "PRACTICE" ? "ai" : "task",
            t.Status == "DONE" ? "done" : "later",
            t.Link ?? "/student/study-plan"
        ));
    }
}
