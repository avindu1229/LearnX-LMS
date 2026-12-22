using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>One student's learning profile, only for a lecturer who teaches that student.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class StudentInsightController(
    CourseAccess access, NpgsqlDataSource db, AnalyticsService analyticsService,
    RecommendationSync recommendationSync
) : ControllerBase
{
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
            """
            SELECT u.id, u.full_name, sp.student_number FROM users u
            LEFT JOIN student_profiles sp ON sp.user_id = u.id WHERE u.id = @studentId
            """,
            new { studentId }
        );
        var results = await analyticsService.ResultsAsync(studentId, courseId);
        var (trend, change) = AnalyticsRules.Trend(results.Select(r => r.Percentage).ToList());
        await recommendationSync.SyncRecommendationsAsync(studentId);
        var recs = await conn.QueryAsync<(int Id, string TopicName, string Type, string Priority, string Reason)>(
            """
            SELECT r.id, t.name, r.rec_type, r.priority, r.reason FROM recommendations r
            JOIN course_topics t ON t.id = r.topic_id
            WHERE r.student_id = @studentId AND r.course_id = @courseId AND r.status = 'NEW'
            ORDER BY CASE r.priority WHEN 'HIGH' THEN 0 WHEN 'MEDIUM' THEN 1 ELSE 2 END
            """,
            new { studentId, courseId }
        );
        var practice = await analyticsService.PracticeAsync(studentId, courseId, null, 30);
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
                topics = await analyticsService.TopicsAsync(studentId, courseId),
                recommendations = recs.Select(r => new
                {
                    id = r.Id, topicName = r.TopicName, type = r.Type, priority = r.Priority,
                    reason = r.Reason,
                }),
            }
        );
    }
}
