using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Students of a course with their average, weakest first.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class ClassStudentsController(CourseAccess access, AnalyticsService analyticsService, NpgsqlDataSource db)
    : ControllerBase
{
    /// <summary>Every student of the course with an average and the weak topics.</summary>
    [HttpGet("lecturer/courses/{courseId:int}/students")]
    public async Task<IActionResult> Students(int courseId, [FromQuery] string? search)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        var settings = await analyticsService.SettingsAsync();
        await using var conn = await db.OpenConnectionAsync();
        var students = await conn.QueryAsync<(int Id, string FullName, string? Number)>(
            """
            SELECT u.id, u.full_name, sp.student_number FROM enrollments e JOIN users u ON u.id = e.student_id
            LEFT JOIN student_profiles sp ON sp.user_id = u.id
            WHERE e.course_id = @courseId AND e.status = 'ACTIVE'
              AND (@search::text IS NULL OR u.full_name ILIKE '%' || @search || '%'
                  OR sp.student_number ILIKE '%' || @search || '%')
            ORDER BY u.full_name LIMIT 200
            """,
            new { courseId, search = TextInput.Clean(search) }
        );
        var results = (
            await conn.QueryAsync<(int StudentId, decimal Percentage)>(
                """
                SELECT student_id, percentage FROM v_exam_results WHERE course_id = @courseId
                ORDER BY released_at
                """,
                new { courseId }
            )
        ).ToLookup(r => r.StudentId);
        var cells = (await ClassScores.ScoresAsync(conn, courseId)).ToLookup(c => c.StudentId);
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
}
