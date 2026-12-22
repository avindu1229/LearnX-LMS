namespace LearnX.Api.Modules.Dashboard;

/// <summary>Collects everything on the admin home page.</summary>
public sealed class AdminDashboard(NpgsqlDataSource db, SystemHealth health, AdminLiveFeed liveFeed)
{
    /// <summary>All cards of the admin in one answer.</summary>
    public async Task<object> LoadAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        var watch = System.Diagnostics.Stopwatch.StartNew();
        var a = await conn.QuerySingleAsync<(int Lecturers, int Payments, int Failed, int Suspended, int Sessions)>(
            $"""
            SELECT (SELECT count(*)::int FROM users WHERE role = 'lecturer' AND status = 'PENDING'),
                   (SELECT count(*)::int FROM payments WHERE status = 'PENDING'),
                   (SELECT count(*)::int FROM account_activity
                       WHERE activity_type IN ('LOGIN_FAILED', 'LOGIN_BLOCKED')
                     AND (created_at AT TIME ZONE 'Asia/Colombo')::date = {SriLankaTime.Today}),
                   (SELECT count(*)::int FROM users WHERE status = 'SUSPENDED'),
                   (SELECT count(*)::int FROM user_sessions WHERE revoked_at IS NULL AND expires_at > now())
            """
        );
        var databaseMs = (int)watch.ElapsedMilliseconds; // how fast the database answered

        return new
        {
            attention = new[]
            {
                Attention("Lecturers waiting for approval", a.Lecturers, "/admin/lecturers/pending", "amber"),
                Attention("Payment slips to check", a.Payments, "/admin/payments", "blue"),
                Attention("Failed sign-ins today", a.Failed, "/admin/activity", "red"),
                Attention("Suspended accounts", a.Suspended, "/admin/users", "violet"),
            },
            signIns = await SignInsAsync(conn),
            live = await liveFeed.LoadAsync(),
            health = await health.LoadAsync(databaseMs, a.Sessions),
        };
    }

    /// <summary>One line of the "Needs attention" card: a count and the page where the admin can fix it.</summary>
    private static object Attention(string label, int count, string to, string tone) =>
        new { label, count, to, tone };

    /// <summary>Sign-ins per role for each of the last 7 days (the bar chart).</summary>
    private static async Task<object> SignInsAsync(NpgsqlConnection conn)
    {
        var signIns = (
            await conn.QueryAsync<(DateOnly Day, string Role, int Count)>(
                $"""
                SELECT (aa.created_at AT TIME ZONE 'Asia/Colombo')::date, u.role, count(*)::int
                FROM account_activity aa JOIN users u ON u.id = aa.user_id
                WHERE aa.activity_type = 'LOGIN_SUCCESS'
                  AND (aa.created_at AT TIME ZONE 'Asia/Colombo')::date > {SriLankaTime.Today} - 7 GROUP BY 1, 2
                """
            )
        ).ToList();
        var today = await conn.ExecuteScalarAsync<DateOnly>($"SELECT {SriLankaTime.Today}");
        return Enumerable
            .Range(0, 7)
            .Select(i =>
            {
                var d = today.AddDays(i - 6);
                int Count(string role) => signIns.Where(s => s.Day == d && s.Role == role).Sum(s => s.Count);
                return new
                {
                    day = d.DayOfWeek.ToString()[..3],
                    students = Count("student"),
                    lecturers = Count("lecturer"),
                    admins = Count("admin"),
                };
            });
    }
}
