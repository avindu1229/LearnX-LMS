namespace LearnX.Api.Modules.Analytics;

/// <summary>One line for each of the lecturer's courses.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class LecturerOverviewController(AnalyticsService analyticsService, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>Lecturer home: one row per own course with the class average and how many students are struggling.</summary>
    [HttpGet("lecturer/overview")]
    public async Task<IActionResult> LecturerOverview()
    {
        var me = User.GetUserId();
        var settings = await analyticsService.SettingsAsync();
        await using var conn = await db.OpenConnectionAsync();
        var courses = await conn.QueryAsync<(int Id, string Title, int Students)>(
            """
            SELECT c.id, c.title, (SELECT count(*)::int FROM enrollments e WHERE e.course_id = c.id
                AND e.status = 'ACTIVE')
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

    /// <summary>One course on the lecturer's overview: class average, struggling students and the weakest topic.</summary>
    private async Task<object> OverviewRowAsync(
        NpgsqlConnection conn, int courseId, string title, int students, AnalyticsSettings settings
    )
    {
        var avg = await conn.ExecuteScalarAsync<decimal?>(
            "SELECT round(avg(percentage), 1) FROM v_exam_results WHERE course_id = @courseId",
            new { courseId }
        );
        var cells = await ClassScores.ScoresAsync(conn, courseId);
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
