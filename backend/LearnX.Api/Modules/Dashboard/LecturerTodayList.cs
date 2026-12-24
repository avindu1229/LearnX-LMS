namespace LearnX.Api.Modules.Dashboard;

/// <summary>The "Today" list of a lecturer: coming exams, and exams with answers to mark.</summary>
public sealed class LecturerTodayList(NpgsqlDataSource db)
{
    /// <summary>Exams first, then marking work.</summary>
    public async Task<IEnumerable<TodayItem>> LoadAsync(int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        var exams = await ExamsAsync(conn, me);
        return exams.Concat(await MarkingAsync(conn, me));
    }

    /// <summary>At most 4 exams that are open now or start in the next 7 days.</summary>
    private static async Task<IEnumerable<TodayItem>> ExamsAsync(NpgsqlConnection conn, int me)
    {
        var exams = await conn.QueryAsync<(
            int Id, string Title, string Course, DateTime Starts, DateTime Ends, int Submitted
        )>(
            """
            SELECT e.id, e.title, c.title, e.starts_at, e.ends_at,
                   (SELECT count(*)::int FROM exam_attempts a WHERE a.exam_id = e.id
                       AND a.status <> 'IN_PROGRESS')
            FROM exams e JOIN courses c ON c.id = e.course_id
            WHERE c.lecturer_id = @me AND e.status = 'SCHEDULED' AND e.ends_at > now()
              AND e.starts_at < now() + interval '7 days'
            ORDER BY e.starts_at LIMIT 4
            """,
            new { me }
        );
        var now = DateTime.UtcNow;
        return exams.Select(e => new TodayItem(
            e.Starts,
            e.Title,
            $"{e.Course} · {e.Submitted} submitted",
            "exam",
            e.Starts <= now && e.Ends > now ? "now" : "later",
            $"/lecturer/exams/{e.Id}"
        ));
    }

    /// <summary>At most 3 exams where students wait for their marks.</summary>
    private static async Task<IEnumerable<TodayItem>> MarkingAsync(NpgsqlConnection conn, int me)
    {
        var marking = await conn.QueryAsync<(int Id, string Title, string Course, int ToMark)>(
            """
            SELECT e.id, e.title, c.title,
                   count(DISTINCT a.id) FILTER (WHERE EXISTS (SELECT 1 FROM attempt_answers aa
                       WHERE aa.attempt_id = a.id AND aa.marks_awarded IS NULL))::int
            FROM exams e JOIN courses c ON c.id = e.course_id JOIN exam_attempts a ON a.exam_id = e.id
              AND a.status <> 'IN_PROGRESS'
            WHERE c.lecturer_id = @me GROUP BY e.id, e.title, c.title
            HAVING count(DISTINCT a.id) FILTER (WHERE EXISTS (SELECT 1 FROM attempt_answers aa
                WHERE aa.attempt_id = a.id AND aa.marks_awarded IS NULL)) > 0
            ORDER BY 4 DESC LIMIT 3
            """,
            new { me }
        );
        return marking.Select(m => new TodayItem(
            null, $"Mark {m.Title}", $"{m.Course} · {m.ToMark} student(s) waiting", "task", "later",
            "/lecturer/marking"
        ));
    }
}
