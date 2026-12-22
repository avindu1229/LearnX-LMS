using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Class overview: average, pass rate, trend and best and weakest topics.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class ClassAnalyticsController(
    CourseAccess access, NpgsqlDataSource db, ClassTopicReader classTopicReader
) : ControllerBase
{
    /// <summary>The main numbers of the class.</summary>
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
                JOIN enrollments e ON e.student_id = r.student_id AND e.course_id = r.course_id
                  AND e.status = 'ACTIVE'
                WHERE r.course_id = @courseId
                """,
                new { courseId }
            )
        ).ToList();
        var topics = await classTopicReader.TopicSummaryAsync(conn, courseId);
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

    /// <summary>How many students are in each score band (for the bar chart).</summary>
    private static object ScoreBands(List<decimal> averages) =>
        new[]
        {
            new { band = "0-49", count = averages.Count(p => p < 50) },
            new { band = "50-69", count = averages.Count(p => p is >= 50 and < 70) },
            new { band = "70-84", count = averages.Count(p => p is >= 70 and < 85) },
            new { band = "85-100", count = averages.Count(p => p >= 85) },
        };
}
