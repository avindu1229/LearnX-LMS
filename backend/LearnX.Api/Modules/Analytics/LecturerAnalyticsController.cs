using System.ComponentModel.DataAnnotations;
using Dapper;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Analytics;

public sealed record ReadinessWeights(
    [Range(0, 1)] decimal Topic,
    [Range(0, 1)] decimal Recent,
    [Range(0, 1)] decimal Practice,
    [Range(0, 50)] decimal WeakPenalty
);

public sealed record SettingsInput(
    [Range(1, 98)] int WeakMax,
    [Range(2, 98)] int NeedsImprovementMax,
    [Range(3, 99)] int GoodMax,
    [Required] ReadinessWeights ReadinessWeights
);

/// <summary>
/// Module 4, lecturer and admin side (API_CONTRACT.md §9.3). A lecturer sees only their own courses, and only students
/// with an ACTIVE enrolment there. Student emails are never included.
/// </summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class LecturerAnalyticsController(NpgsqlDataSource db, AnalyticsService analytics, CourseAccess access)
    : ControllerBase
{
    /// <summary>Every (active student, topic) pair of the course: marks-weighted percentage from released exams.</summary>
    private sealed class Cell
    {
        public int StudentId { get; init; }
        public int TopicId { get; init; }
        public decimal Scored { get; init; }
        public decimal Max { get; init; }
        public decimal Pct => Max <= 0 ? 0 : Math.Round(100m * Scored / Max, 1);
    }

    private async Task<List<Cell>> CellsAsync(NpgsqlConnection conn, int courseId) =>
        (
            await conn.QueryAsync<Cell>(
                """
                SELECT o.student_id, o.topic_id, sum(o.marks_awarded) AS scored, sum(o.max_marks) AS max
                FROM v_question_outcomes o
                JOIN enrollments e ON e.student_id = o.student_id AND e.course_id = o.course_id AND e.status = 'ACTIVE'
                WHERE o.course_id = @courseId GROUP BY o.student_id, o.topic_id
                """,
                new { courseId }
            )
        ).AsList();

    [HttpGet("lecturer/courses/{courseId:int}/analytics")]
    public async Task<IActionResult> Overview(int courseId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var studentCount = await conn.ExecuteScalarAsync<int>(
            "SELECT count(*)::int FROM enrollments WHERE course_id = @courseId AND status = 'ACTIVE'",
            new { courseId }
        );
        var results = (
            await conn.QueryAsync<(
                int StudentId, int ExamId, string Title, decimal Percentage, DateTime ReleasedAt,
                decimal? Pass
            )>(
                """
                SELECT r.student_id, r.exam_id, r.exam_title, r.percentage, r.released_at, x.pass_percentage
                FROM v_exam_results r JOIN exams x ON x.id = r.exam_id
                JOIN enrollments e ON e.student_id = r.student_id AND e.course_id = r.course_id AND e.status = 'ACTIVE'
                WHERE r.course_id = @courseId
                """,
                new { courseId }
            )
        ).ToList();
        var topics = await TopicSummaryAsync(conn, courseId);
        var withPass = results.Where(r => r.Pass is not null).ToList();
        var perStudent = results.GroupBy(r => r.StudentId).Select(g => g.Average(r => r.Percentage)).ToList();
        return Ok(
            new
            {
                studentCount,
                assessedCount = perStudent.Count,
                classAverage = results.Count > 0 ? Math.Round(results.Average(r => r.Percentage), 1) : (decimal?)null,
                passRate = withPass.Count > 0
                    ? Math.Round(100m * withPass.Count(r => r.Percentage >= r.Pass) / withPass.Count, 1)
                    : (decimal?)null,
                trend = results
                    .GroupBy(r => (r.ExamId, r.Title))
                    .Select(g => new
                    {
                        examId = g.Key.ExamId,
                        title = g.Key.Title,
                        date = g.Max(r => r.ReleasedAt),
                        average = Math.Round(g.Average(r => r.Percentage), 1),
                    })
                    .OrderBy(x => x.date),
                strongestTopics = topics
                    .Where(t => t.ClassPercentage is not null)
                    .OrderByDescending(t => t.ClassPercentage)
                    .Take(3),
                weakestTopics = topics
                    .Where(t => t.ClassPercentage is not null)
                    .OrderBy(t => t.ClassPercentage)
                    .Take(3),
                distribution = ScoreBands(perStudent),
            }
        );
    }

    public sealed record TopicSummary(
        int TopicId, string TopicName, decimal? ClassPercentage, string? Status, int StudentsWeak,
        int StudentsAssessed
    );

    private async Task<List<TopicSummary>> TopicSummaryAsync(NpgsqlConnection conn, int courseId)
    {
        var settings = await analytics.SettingsAsync();
        var cells = await CellsAsync(conn, courseId);
        var topics = await conn.QueryAsync<(int Id, string Name)>(
            "SELECT id, name FROM course_topics WHERE course_id = @courseId ORDER BY order_no",
            new { courseId }
        );
        return topics
            .Select(t =>
            {
                var c = cells.Where(x => x.TopicId == t.Id).ToList();
                decimal? pct = c.Count > 0 ? Math.Round(c.Average(x => x.Pct), 1) : null;
                return new TopicSummary(
                    t.Id,
                    t.Name,
                    pct,
                    pct is { } p ? AnalyticsRules.Status(p, settings) : null,
                    c.Count(x => AnalyticsRules.Status(x.Pct, settings) == "WEAK"),
                    c.Count
                );
            })
            .ToList();
    }

    [HttpGet("lecturer/courses/{courseId:int}/topics")]
    public async Task<IActionResult> Topics(int courseId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        return Ok(await TopicSummaryAsync(conn, courseId));
    }

    [HttpGet("lecturer/courses/{courseId:int}/heatmap")]
    public async Task<IActionResult> Heatmap(int courseId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        var settings = await analytics.SettingsAsync();
        await using var conn = await db.OpenConnectionAsync();
        var topics = (
            await conn.QueryAsync<(int Id, string Name)>(
                "SELECT id, name FROM course_topics WHERE course_id = @courseId ORDER BY order_no",
                new { courseId }
            )
        ).ToList();
        var students = await conn.QueryAsync<(int Id, string FullName, string? Number)>(
            """
            SELECT u.id, u.full_name, sp.student_number FROM enrollments e JOIN users u ON u.id = e.student_id
            LEFT JOIN student_profiles sp ON sp.user_id = u.id WHERE e.course_id = @courseId AND e.status = 'ACTIVE' ORDER BY u.full_name
            """,
            new { courseId }
        );
        var cells = (await CellsAsync(conn, courseId)).ToDictionary(c => (c.StudentId, c.TopicId));
        return Ok(
            new
            {
                topics = topics.Select(t => new { id = t.Id, name = t.Name }),
                students = students.Select(s => new
                {
                    studentId = s.Id,
                    fullName = s.FullName,
                    studentNumber = s.Number,
                    cells = topics.Select(t =>
                        cells.TryGetValue((s.Id, t.Id), out var c)
                            ? new
                            {
                                topicId = t.Id,
                                percentage = (decimal?)c.Pct,
                                status = AnalyticsRules.Status(c.Pct, settings),
                            }
                            : new
                            {
                                topicId = t.Id,
                                percentage = (decimal?)null,
                                status = (string)null!,
                            }
                    ),
                }),
            }
        );
    }

    /// <summary>Question quality: correct rate per question. TOO_HARD under 30%, TOO_EASY over 95% (5+ attempts).</summary>
    [HttpGet("lecturer/courses/{courseId:int}/questions")]
    public async Task<IActionResult> Questions(int courseId, [FromQuery] int? examId, [FromQuery] int? topicId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<(
            int Id, string Text, string Topic, string Type, string Difficulty, int Attempts,
            int Correct, decimal Avg
        )>(
            """
            SELECT q.id, left(q.question_text, 200), t.name, q.question_type, q.difficulty, count(*)::int,
                   count(*) FILTER (WHERE o.is_correct)::int, round(avg(o.marks_awarded), 2)
            FROM v_question_outcomes o JOIN questions q ON q.id = o.question_id JOIN course_topics t ON t.id = q.topic_id
            WHERE o.course_id = @courseId AND (@examId::int IS NULL OR o.exam_id = @examId) AND (@topicId::int IS NULL OR o.topic_id = @topicId)
            GROUP BY q.id, q.question_text, t.name, q.question_type, q.difficulty
            ORDER BY count(*) FILTER (WHERE o.is_correct)::numeric / count(*)
            """,
            new { courseId, examId, topicId }
        );
        return Ok(
            rows.Select(r =>
            {
                var rate = Math.Round(100m * r.Correct / r.Attempts, 1);
                return new
                {
                    questionId = r.Id,
                    text = r.Text,
                    topicName = r.Topic,
                    type = r.Type,
                    difficulty = r.Difficulty,
                    attempts = r.Attempts,
                    correctRate = rate,
                    averageMarks = r.Avg,
                    flag = r.Attempts >= 5
                        ? rate < 30
                            ? "TOO_HARD"
                            : rate > 95
                                ? "TOO_EASY"
                                : null
                        : null,
                };
            })
        );
    }

    [HttpGet("lecturer/courses/{courseId:int}/students")]
    public async Task<IActionResult> Students(int courseId, [FromQuery] string? search)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        var settings = await analytics.SettingsAsync();
        await using var conn = await db.OpenConnectionAsync();
        var students = await conn.QueryAsync<(int Id, string FullName, string? Number)>(
            """
            SELECT u.id, u.full_name, sp.student_number FROM enrollments e JOIN users u ON u.id = e.student_id
            LEFT JOIN student_profiles sp ON sp.user_id = u.id
            WHERE e.course_id = @courseId AND e.status = 'ACTIVE'
              AND (@search::text IS NULL OR u.full_name ILIKE '%' || @search || '%' OR sp.student_number ILIKE '%' || @search || '%')
            ORDER BY u.full_name LIMIT 200
            """,
            new { courseId, search = TextInput.Clean(search) }
        );
        var results = (
            await conn.QueryAsync<(int StudentId, decimal Percentage)>(
                "SELECT student_id, percentage FROM v_exam_results WHERE course_id = @courseId ORDER BY released_at",
                new { courseId }
            )
        ).ToLookup(r => r.StudentId);
        var cells = (await CellsAsync(conn, courseId)).ToLookup(c => c.StudentId);
        return Ok(
            students
                .Select(s =>
                {
                    var p = results[s.Id].Select(r => r.Percentage).ToList();
                    return new
                    {
                        studentId = s.Id,
                        fullName = s.FullName,
                        studentNumber = s.Number,
                        overallPercentage = p.Count > 0 ? Math.Round(p.Average(), 1) : (decimal?)null,
                        weakTopics = cells[s.Id].Count(c => AnalyticsRules.Status(c.Pct, settings) == "WEAK"),
                        trend = AnalyticsRules.Trend(p).Trend,
                    };
                })
                .OrderBy(s => s.overallPercentage ?? 101)
        );
    }

    /// <summary>One student's learning profile in ONE of the lecturer's courses (404 if the student is not active there).</summary>
    [HttpGet("lecturer/students/{studentId:int}/insight")]
    public async Task<IActionResult> Insight(int studentId, [FromQuery] int courseId)
    {
        var me = User.GetUserId();
        var allowed =
            User.GetRole() == Roles.Admin
                ? await access.IsEnrolledAsync(courseId, studentId)
                : await access.IsStudentInLecturerCourseAsync(studentId, me, courseId);
        if (!allowed)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var student = await conn.QuerySingleAsync<(int Id, string FullName, string? Number)>(
            "SELECT u.id, u.full_name, sp.student_number FROM users u LEFT JOIN student_profiles sp ON sp.user_id = u.id WHERE u.id = @studentId",
            new { studentId }
        );
        var results = await analytics.ResultsAsync(studentId, courseId);
        var (trend, change) = AnalyticsRules.Trend(results.Select(r => r.Percentage).ToList());
        await analytics.SyncRecommendationsAsync(studentId);
        var recs = await conn.QueryAsync<(int Id, string TopicName, string Type, string Priority, string Reason)>(
            """
            SELECT r.id, t.name, r.rec_type, r.priority, r.reason FROM recommendations r JOIN course_topics t ON t.id = r.topic_id
            WHERE r.student_id = @studentId AND r.course_id = @courseId AND r.status = 'NEW'
            ORDER BY CASE r.priority WHEN 'HIGH' THEN 0 WHEN 'MEDIUM' THEN 1 ELSE 2 END
            """,
            new { studentId, courseId }
        );
        var practice = await analytics.PracticeAsync(studentId, courseId, null, 30);
        return Ok(
            new
            {
                student = new { id = student.Id, fullName = student.FullName, studentNumber = student.Number },
                performance = new
                {
                    overallPercentage = results.Count > 0
                        ? Math.Round(results.Average(r => r.Percentage), 1)
                        : (decimal?)null,
                    assessmentCount = results.Count,
                    trend,
                    change,
                    history = results.Select(r => new { r.ExamId, title = r.Title, r.Percentage, r.ReleasedAt }),
                },
                practice = new { attempted = practice.Attempted, correct = practice.Correct },
                topics = await analytics.TopicsAsync(studentId, courseId),
                recommendations = recs.Select(r => new
                {
                    id = r.Id, topicName = r.TopicName, type = r.Type, priority = r.Priority,
                    reason = r.Reason,
                }),
            }
        );
    }

    [HttpGet("lecturer/courses/{courseId:int}/progress")]
    public async Task<IActionResult> Progress(int courseId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var points = await conn.QueryAsync<(DateTime Date, decimal Avg)>(
            """
            SELECT date_trunc('day', released_at), round(avg(percentage), 1) FROM v_exam_results WHERE course_id = @courseId
            GROUP BY 1 ORDER BY 1
            """,
            new { courseId }
        );
        return Ok(new { points = points.Select(p => new { date = p.Date, classAverage = p.Avg }) });
    }

    /// <summary>Lecturer home: one row per own course with the class average and how many students are struggling.</summary>
    [HttpGet("lecturer/overview")]
    public async Task<IActionResult> LecturerOverview()
    {
        var me = User.GetUserId();
        var settings = await analytics.SettingsAsync();
        await using var conn = await db.OpenConnectionAsync();
        var courses = await conn.QueryAsync<(int Id, string Title, int Students)>(
            """
            SELECT c.id, c.title, (SELECT count(*)::int FROM enrollments e WHERE e.course_id = c.id AND e.status = 'ACTIVE')
            FROM courses c WHERE c.lecturer_id = @me AND c.status <> 'ARCHIVED' ORDER BY c.title
            """,
            new { me }
        );
        var list = new List<object>();
        foreach (var c in courses)
        {
            list.Add(await OverviewRowAsync(conn, c.Id, c.Title, c.Students, settings));
        }
        return Ok(list);
    }

    [HttpGet("admin/analytics/settings")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> GetSettings() => Ok(ToDto(await analytics.SettingsAsync()));

    [HttpPut("admin/analytics/settings")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> PutSettings(SettingsInput input)
    {
        var w = input.ReadinessWeights;
        if (!(input.WeakMax < input.NeedsImprovementMax && input.NeedsImprovementMax < input.GoodMax))
            return this.Error(400, "Bands must go up: weak < needs improvement < good.");
        if (w.Topic + w.Recent + w.Practice != 1)
            return this.Error(400, "The three readiness weights must add up to 1.");
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE analytics_settings SET weak_max = @WeakMax, needs_improvement_max = @NeedsImprovementMax, good_max = @GoodMax,
                   w_topic = @Topic, w_recent = @Recent, w_practice = @Practice, weak_penalty = @WeakPenalty, updated_by = @me, updated_at = now()
            WHERE id = 1
            """,
            new
            {
                input.WeakMax, input.NeedsImprovementMax, input.GoodMax, w.Topic, w.Recent, w.Practice,
                w.WeakPenalty, me = User.GetUserId(),
            }
        );
        return Ok(ToDto(await analytics.SettingsAsync()));
    }

    /// <summary>Rebuilds every student's recommendations (after seeding or a settings change).</summary>
    [HttpPost("admin/analytics/recalculate")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Recalculate()
    {
        await using var conn = await db.OpenConnectionAsync();
        var ids = (
            await conn.QueryAsync<int>("SELECT DISTINCT student_id FROM enrollments WHERE status = 'ACTIVE'")
        ).ToList();
        foreach (var id in ids)
            await analytics.SyncRecommendationsAsync(id);
        return Ok(new { students = ids.Count });
    }

    private static object ToDto(AnalyticsSettings s) =>
        new
        {
            s.WeakMax,
            s.NeedsImprovementMax,
            s.GoodMax,
            readinessWeights = new
            {
                topic = s.WTopic, recent = s.WRecent, practice = s.WPractice,
                weakPenalty = s.WeakPenalty,
            },
        };

    /// <summary>How many students are in each score band (for the bar chart).</summary>
    private static object ScoreBands(List<decimal> averages) =>
        new[]
        {
            new { band = "0-49", count = averages.Count(p => p < 50) },
            new { band = "50-69", count = averages.Count(p => p is >= 50 and < 70) },
            new { band = "70-84", count = averages.Count(p => p is >= 70 and < 85) },
            new { band = "85-100", count = averages.Count(p => p >= 85) },
        };

    /// <summary>One course on the lecturer's overview: class average, struggling students and the weakest topic.</summary>
    private async Task<object> OverviewRowAsync(
        NpgsqlConnection conn, int courseId, string title, int students, AnalyticsSettings settings
    )
    {
        var avg = await conn.ExecuteScalarAsync<decimal?>(
            "SELECT round(avg(percentage), 1) FROM v_exam_results WHERE course_id = @courseId",
            new { courseId }
        );
        var cells = await CellsAsync(conn, courseId);
        var weakTopic = cells
            .GroupBy(x => x.TopicId)
            .Select(g => (TopicId: g.Key, Avg: g.Average(x => x.Pct)))
            .OrderBy(x => x.Avg)
            .FirstOrDefault();
        var weakName =
            weakTopic.TopicId == 0
                ? null
                : await conn.ExecuteScalarAsync<string>(
                    "SELECT name FROM course_topics WHERE id = @TopicId",
                    new { weakTopic.TopicId }
                );
        return new
        {
            courseId,
            title,
            students,
            classAverage = avg,
            strugglingStudents = cells
                .GroupBy(x => x.StudentId)
                .Count(g => g.Any(x => AnalyticsRules.Status(x.Pct, settings) == "WEAK")),
            weakestTopic = weakName is null
                ? null
                : new
                {
                    topicId = weakTopic.TopicId,
                    name = weakName,
                    classPercentage = Math.Round(weakTopic.Avg, 1),
                },
        };
    }
}
