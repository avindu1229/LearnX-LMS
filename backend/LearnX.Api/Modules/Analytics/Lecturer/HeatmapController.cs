using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>The heatmap: students in rows, topics in columns, colour shows the level.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class HeatmapController(CourseAccess access, AnalyticsService analyticsService, NpgsqlDataSource db)
    : ControllerBase
{
    /// <summary>A table of students and topics, coloured by result.</summary>
    [HttpGet("lecturer/courses/{courseId:int}/heatmap")]
    public async Task<IActionResult> Heatmap(int courseId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        var settings = await analyticsService.SettingsAsync();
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
            LEFT JOIN student_profiles sp ON sp.user_id = u.id WHERE e.course_id = @courseId
              AND e.status = 'ACTIVE' ORDER BY u.full_name
            """,
            new { courseId }
        );
        var cells = (await ClassScores.ScoresAsync(conn, courseId)).ToDictionary(c => (c.StudentId, c.TopicId));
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
}
