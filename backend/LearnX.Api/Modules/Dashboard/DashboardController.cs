using Dapper;
using LearnX.Api.Common.Security;
using LearnX.Api.Modules.Engagement;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Dashboard;

/// <summary>
/// One call per role that fills the dashboard cards with real numbers (API_CONTRACT.md §12).
/// Every query is limited to the signed-in user: a student sees only their own data, a lecturer only their own courses.
/// "Today" and "this week" use Sri Lanka time (Asia/Colombo), and weeks start on Monday.
/// </summary>
[ApiController]
[Route("api/dashboard")]
[Authorize]
public sealed class DashboardController(NpgsqlDataSource db, IConfiguration config) : ControllerBase
{
    private const string Today = "(now() AT TIME ZONE 'Asia/Colombo')::date";
    private const string WeekStart = "date_trunc('week', now() AT TIME ZONE 'Asia/Colombo')::date";
    private static readonly DateTime StartedAt = DateTime.UtcNow;

    // Weekly goal targets shown on the student dashboard. Change them here.
    public const int GoalLessons = 5,
        GoalPractice = 3,
        GoalFlashcards = 3,
        GoalStudyDays = 5;

    [HttpGet("student")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Student()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var p = new { me };

        var xp = await conn.ExecuteScalarAsync<int>(
            "SELECT COALESCE(sum(points), 0)::int FROM point_transactions WHERE student_id = @me",
            p
        );
        var (level, current, target) = EngagementRules.Level(xp);
        var streak = await conn.QuerySingleOrDefaultAsync<(int Current, int Longest, DateOnly? Last)>(
            "SELECT current_streak, longest_streak, last_activity_date FROM streaks WHERE student_id = @me",
            p
        );
        var today = await conn.ExecuteScalarAsync<DateOnly>($"SELECT {Today}");
        // A streak only counts if the student learned today or yesterday.
        var currentStreak = streak.Last is { } last && last >= today.AddDays(-1) ? streak.Current : 0;

        // Last 16 weeks of learning days (Monday..Sunday columns).
        var days = (
            await conn.QueryAsync<(DateOnly Day, int Activities)>(
                $"SELECT day, activities FROM learning_days WHERE student_id = @me AND day >= {WeekStart} - 105",
                p
            )
        ).ToDictionary(d => d.Day, d => d.Activities);
        var weekStart = await conn.ExecuteScalarAsync<DateOnly>($"SELECT {WeekStart}");
        var heatmap = Enumerable
            .Range(0, 16)
            .Select(w =>
                Enumerable
                    .Range(0, 7)
                    .Select(d => days.GetValueOrDefault(weekStart.AddDays((w - 15) * 7 + d)))
                    .ToArray()
            )
            .ToArray();
        var week = Enumerable
            .Range(0, 7)
            .Select(d =>
            {
                var date = weekStart.AddDays(d);
                return new
                {
                    day = "MTWTFSS"[d].ToString(),
                    date,
                    done = days.ContainsKey(date),
                    today = date == today,
                };
            })
            .ToArray();
        var activitySpark = Enumerable.Range(0, 7).Select(i => days.GetValueOrDefault(today.AddDays(i - 6))).ToArray();

        var kpi = await conn.QuerySingleAsync<(int Courses, int ActivitiesWeek, decimal? Average)>(
            $"""
            SELECT (SELECT count(*)::int FROM enrollments WHERE student_id = @me AND status = 'ACTIVE'),
                   (SELECT COALESCE(sum(activities), 0)::int FROM learning_days WHERE student_id = @me AND day >= {WeekStart}),
                   (SELECT round(avg(percentage), 1) FROM v_exam_results WHERE student_id = @me)
            """,
            p
        );
        var scores = (
            await conn.QueryAsync<decimal>(
                "SELECT percentage FROM (SELECT percentage, released_at FROM v_exam_results WHERE student_id = @me ORDER BY released_at DESC LIMIT 6) x ORDER BY released_at",
                p
            )
        ).ToArray();

        var goal = await conn.QuerySingleAsync<(int Lessons, int Practice, int Flashcards, int Days)>(
            $"""
            SELECT count(*) FILTER (WHERE activity = 'LESSON_COMPLETED')::int, count(*) FILTER (WHERE activity = 'PRACTICE_COMPLETED')::int,
                   count(*) FILTER (WHERE activity = 'FLASHCARDS_REVIEWED')::int,
                   (SELECT count(*)::int FROM learning_days WHERE student_id = @me AND day >= {WeekStart})
            FROM point_transactions WHERE student_id = @me AND (created_at AT TIME ZONE 'Asia/Colombo')::date >= {WeekStart}
            """,
            p
        );

        // Today: exams open now or in the next 7 days, plus today's study-plan items.
        var exams = await conn.QueryAsync<(
            int Id, string Title, string Course, DateTime Starts, DateTime Ends, bool Done
        )>(
            """
            SELECT u.exam_id, u.title, c.title, u.starts_at, u.ends_at,
                   EXISTS (SELECT 1 FROM exam_attempts a WHERE a.exam_id = u.exam_id AND a.student_id = @me AND a.status <> 'IN_PROGRESS')
            FROM v_upcoming_exams u JOIN courses c ON c.id = u.course_id
            JOIN enrollments e ON e.course_id = u.course_id AND e.student_id = @me AND e.status = 'ACTIVE'
            WHERE u.starts_at < now() + interval '7 days' ORDER BY u.starts_at LIMIT 4
            """,
            p
        );
        var tasks = await conn.QueryAsync<(
            int Id, string Activity, string Type, int Minutes, string Status, string? Link
        )>(
            $"""
            SELECT i.id, i.activity, i.activity_type, i.duration_minutes, i.status, i.link
            FROM study_plan_items i JOIN study_plans s ON s.id = i.plan_id
            WHERE s.student_id = @me AND s.status = 'ACTIVE' AND i.item_date = {Today} AND i.activity_type <> 'REST'
            ORDER BY i.id LIMIT 4
            """,
            p
        );
        var now = DateTime.UtcNow;
        var todayItems = exams
            .Select(e => new
            {
                at = (DateTime?)e.Starts,
                title = e.Title,
                meta = $"{e.Course} · exam",
                kind = "exam",
                state = e.Done ? "done"
                : e.Starts <= now && e.Ends > now ? "now"
                : "later",
                link = $"/student/exams",
            })
            .Concat(
                tasks.Select(t => new
                {
                    at = (DateTime?)null,
                    title = t.Activity,
                    meta = $"Study plan · {t.Minutes} min",
                    kind = t.Type == "PRACTICE" ? "ai" : "task",
                    state = t.Status == "DONE" ? "done" : "later",
                    link = t.Link ?? "/student/study-plan",
                })
            );

        return Ok(
            new
            {
                level = new { level, xp, current, target },
                streak = new { current = currentStreak, longest = streak.Longest },
                week,
                kpis = new
                {
                    courses = kpi.Courses, activitiesThisWeek = kpi.ActivitiesWeek, activitySpark,
                    averageScore = kpi.Average, scoreSpark = scores,
                },
                weeklyGoal = new
                {
                    lessons = new { done = goal.Lessons, target = GoalLessons },
                    practice = new { done = goal.Practice, target = GoalPractice },
                    flashcards = new { done = goal.Flashcards, target = GoalFlashcards },
                    studyDays = new { done = goal.Days, target = GoalStudyDays },
                },
                today = todayItems,
                heatmap = new { weeks = heatmap, total = days.Values.Sum(), longestStreak = streak.Longest },
            }
        );
    }

    [HttpGet("lecturer")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Lecturer()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var p = new { me };

        // Written answers (not auto-marked) in finished attempts whose result is not released yet.
        var k = await conn.QuerySingleAsync<(
            int Courses, int Students, int NewStudents, int ToMark, int Marked, int ToRelease,
            decimal? Average, int DraftQuestions, int ExamsToday
        )>(
            $"""
            WITH mine AS (SELECT id FROM courses WHERE lecturer_id = @me AND status <> 'ARCHIVED'),
            written AS (
                SELECT aa.marks_awarded FROM attempt_answers aa
                JOIN exam_attempts a ON a.id = aa.attempt_id AND a.status <> 'IN_PROGRESS'
                JOIN exams e ON e.id = a.exam_id AND e.course_id IN (SELECT id FROM mine)
                JOIN questions q ON q.id = aa.question_id AND q.question_type IN ('SHORT_ANSWER', 'STRUCTURED', 'ESSAY')
                LEFT JOIN results r ON r.attempt_id = a.id
                WHERE r.status IS DISTINCT FROM 'RELEASED')
            SELECT (SELECT count(*)::int FROM mine),
                   (SELECT count(DISTINCT student_id)::int FROM enrollments WHERE status = 'ACTIVE' AND course_id IN (SELECT id FROM mine)),
                   (SELECT count(DISTINCT student_id)::int FROM enrollments WHERE status = 'ACTIVE' AND course_id IN (SELECT id FROM mine) AND enrolled_at > now() - interval '7 days'),
                   (SELECT count(*)::int FROM written WHERE marks_awarded IS NULL),
                   (SELECT count(*)::int FROM written WHERE marks_awarded IS NOT NULL),
                   (SELECT count(*)::int FROM results r JOIN exam_attempts a ON a.id = r.attempt_id JOIN exams e ON e.id = a.exam_id
                     WHERE r.status IN ('DRAFT', 'VERIFIED') AND e.course_id IN (SELECT id FROM mine)),
                   (SELECT round(avg(percentage), 1) FROM v_exam_results WHERE course_id IN (SELECT id FROM mine)),
                   (SELECT count(*)::int FROM questions WHERE status = 'DRAFT' AND course_id IN (SELECT id FROM mine)),
                   (SELECT count(*)::int FROM exams WHERE status = 'SCHEDULED' AND course_id IN (SELECT id FROM mine)
                     AND (starts_at AT TIME ZONE 'Asia/Colombo')::date = {Today})
            """,
            p
        );

        var exams = await conn.QueryAsync<(
            int Id, string Title, string Course, DateTime Starts, DateTime Ends, int Submitted
        )>(
            """
            SELECT e.id, e.title, c.title, e.starts_at, e.ends_at,
                   (SELECT count(*)::int FROM exam_attempts a WHERE a.exam_id = e.id AND a.status <> 'IN_PROGRESS')
            FROM exams e JOIN courses c ON c.id = e.course_id
            WHERE c.lecturer_id = @me AND e.status = 'SCHEDULED' AND e.ends_at > now() AND e.starts_at < now() + interval '7 days'
            ORDER BY e.starts_at LIMIT 4
            """,
            p
        );
        var marking = await conn.QueryAsync<(int Id, string Title, string Course, int ToMark)>(
            """
            SELECT e.id, e.title, c.title,
                   count(DISTINCT a.id) FILTER (WHERE EXISTS (SELECT 1 FROM attempt_answers aa WHERE aa.attempt_id = a.id AND aa.marks_awarded IS NULL))::int
            FROM exams e JOIN courses c ON c.id = e.course_id JOIN exam_attempts a ON a.exam_id = e.id AND a.status <> 'IN_PROGRESS'
            WHERE c.lecturer_id = @me GROUP BY e.id, e.title, c.title
            HAVING count(DISTINCT a.id) FILTER (WHERE EXISTS (SELECT 1 FROM attempt_answers aa WHERE aa.attempt_id = a.id AND aa.marks_awarded IS NULL)) > 0
            ORDER BY 4 DESC LIMIT 3
            """,
            p
        );
        var now = DateTime.UtcNow;
        var today = exams
            .Select(e => new
            {
                at = (DateTime?)e.Starts,
                title = e.Title,
                meta = $"{e.Course} · {e.Submitted} submitted",
                kind = "exam",
                state = e.Starts <= now && e.Ends > now ? "now" : "later",
                link = $"/lecturer/exams/{e.Id}",
            })
            .Concat(
                marking.Select(m => new
                {
                    at = (DateTime?)null,
                    title = $"Mark {m.Title}",
                    meta = $"{m.Course} · {m.ToMark} student(s) waiting",
                    kind = "task",
                    state = "later",
                    link = "/lecturer/marking",
                })
            );

        // Class activity: learning activities by students in my courses, per day, last 16 weeks.
        var weekStart = await conn.ExecuteScalarAsync<DateOnly>($"SELECT {WeekStart}");
        var days = (
            await conn.QueryAsync<(DateOnly Day, int Count)>(
                $"""
                SELECT (pt.created_at AT TIME ZONE 'Asia/Colombo')::date, count(*)::int FROM point_transactions pt
                JOIN courses c ON c.id = pt.course_id AND c.lecturer_id = @me
                WHERE pt.created_at > ({WeekStart} - 105)::timestamp AT TIME ZONE 'Asia/Colombo' GROUP BY 1
                """,
                p
            )
        ).ToDictionary(d => d.Day, d => d.Count);
        var heatmap = Enumerable
            .Range(0, 16)
            .Select(w =>
                Enumerable
                    .Range(0, 7)
                    .Select(d => days.GetValueOrDefault(weekStart.AddDays((w - 15) * 7 + d)))
                    .ToArray()
            )
            .ToArray();
        var activeWeek = await conn.ExecuteScalarAsync<int>(
            $"""
            SELECT count(DISTINCT pt.student_id)::int FROM point_transactions pt JOIN courses c ON c.id = pt.course_id AND c.lecturer_id = @me
            WHERE (pt.created_at AT TIME ZONE 'Asia/Colombo')::date >= {WeekStart}
            """,
            p
        );

        var totalWritten = k.ToMark + k.Marked;
        return Ok(
            new
            {
                kpis = new
                {
                    courses = k.Courses, activeStudents = k.Students, newStudentsWeek = k.NewStudents,
                    answersToMark = k.ToMark, resultsToRelease = k.ToRelease, classAverage = k.Average,
                },
                hero = new
                {
                    markedPercent = totalWritten == 0 ? 100 : (int)Math.Round(100.0 * k.Marked / totalWritten),
                    examsToday = k.ExamsToday,
                    draftQuestions = k.DraftQuestions,
                },
                today,
                activity = new { weeks = heatmap, total = days.Values.Sum(), activeStudentsWeek = activeWeek },
            }
        );
    }

    [HttpGet("admin")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Admin()
    {
        await using var conn = await db.OpenConnectionAsync();
        var watch = System.Diagnostics.Stopwatch.StartNew();
        var a = await conn.QuerySingleAsync<(int Lecturers, int Payments, int Failed, int Suspended, int Sessions)>(
            $"""
            SELECT (SELECT count(*)::int FROM users WHERE role = 'lecturer' AND status = 'PENDING'),
                   (SELECT count(*)::int FROM payments WHERE status = 'PENDING'),
                   (SELECT count(*)::int FROM account_activity WHERE activity_type IN ('LOGIN_FAILED', 'LOGIN_BLOCKED')
                     AND (created_at AT TIME ZONE 'Asia/Colombo')::date = {Today}),
                   (SELECT count(*)::int FROM users WHERE status = 'SUSPENDED'),
                   (SELECT count(*)::int FROM user_sessions WHERE revoked_at IS NULL AND expires_at > now())
            """
        );
        var dbMs = (int)watch.ElapsedMilliseconds;

        var signIns = (
            await conn.QueryAsync<(DateOnly Day, string Role, int Count)>(
                $"""
                SELECT (aa.created_at AT TIME ZONE 'Asia/Colombo')::date, u.role, count(*)::int FROM account_activity aa JOIN users u ON u.id = aa.user_id
                WHERE aa.activity_type = 'LOGIN_SUCCESS' AND (aa.created_at AT TIME ZONE 'Asia/Colombo')::date > {Today} - 7 GROUP BY 1, 2
                """
            )
        ).ToList();
        var today = await conn.ExecuteScalarAsync<DateOnly>($"SELECT {Today}");
        var signInDays = Enumerable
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

        // Live activity: the newest things that happened. Names are shortened ("Kasun P.") and no marks are shown.
        var live = await conn.QueryAsync<(string Kind, string Who, string What, DateTime At)>(
            """
            (SELECT 'join', full_name, 'joined LearnX as a ' || role, created_at FROM users ORDER BY created_at DESC LIMIT 8)
            UNION ALL
            (SELECT 'exam', u.full_name, 'submitted ' || e.title, a.submitted_at FROM exam_attempts a JOIN users u ON u.id = a.student_id JOIN exams e ON e.id = a.exam_id
              WHERE a.submitted_at IS NOT NULL ORDER BY a.submitted_at DESC LIMIT 8)
            UNION ALL
            (SELECT 'upload', u.full_name, 'uploaded ' || m.title, m.uploaded_at FROM course_materials m JOIN users u ON u.id = m.uploaded_by ORDER BY m.uploaded_at DESC LIMIT 8)
            UNION ALL
            (SELECT 'badge', u.full_name, 'earned the ' || b.name || ' badge', sb.earned_at FROM student_badges sb JOIN users u ON u.id = sb.student_id JOIN badges b ON b.id = sb.badge_id
              ORDER BY sb.earned_at DESC LIMIT 8)
            UNION ALL
            (SELECT 'payment', u.full_name, 'uploaded a payment slip', p.submitted_at FROM payments p JOIN users u ON u.id = p.student_id
              WHERE p.submitted_at IS NOT NULL ORDER BY p.submitted_at DESC LIMIT 8)
            ORDER BY 4 DESC LIMIT 10
            """
        );
        var ai = await conn.QuerySingleAsync<(int Calls, int Failures)>(
            """
            SELECT count(*) FILTER (WHERE success)::int, count(*) FILTER (WHERE NOT success)::int
            FROM ai_usage WHERE created_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Colombo') AT TIME ZONE 'Asia/Colombo'
            """
        );

        return Ok(
            new
            {
                attention = new object[]
                {
                    new
                    {
                        label = "Lecturers waiting for approval",
                        count = a.Lecturers,
                        to = "/admin/lecturers/pending",
                        tone = "amber",
                    },
                    new
                    {
                        label = "Payment slips to check",
                        count = a.Payments,
                        to = "/admin/payments",
                        tone = "blue",
                    },
                    new
                    {
                        label = "Failed sign-ins today",
                        count = a.Failed,
                        to = "/admin/activity",
                        tone = "red",
                    },
                    new
                    {
                        label = "Suspended accounts",
                        count = a.Suspended,
                        to = "/admin/users",
                        tone = "violet",
                    },
                },
                signIns = signInDays,
                live = live.Select(l => new
                {
                    kind = l.Kind,
                    who = EngagementRules.DisplayName(l.Who),
                    what = l.What,
                    at = l.At,
                }),
                health = new
                {
                    database = "OK",
                    databaseLatencyMs = dbMs,
                    activeSessions = a.Sessions,
                    uptimeHours = (int)(DateTime.UtcNow - StartedAt).TotalHours,
                    aiConfigured = !string.IsNullOrWhiteSpace(config["GEMINI_API_KEY"]),
                    aiCallsToday = ai.Calls,
                    aiFailuresToday = ai.Failures,
                    emailConfigured = !string.IsNullOrWhiteSpace(config["SMTP_HOST"]),
                },
            }
        );
    }
}
