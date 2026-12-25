namespace LearnX.Api.Modules.Analytics;

/// <summary>The student's own progress: overall average and all topics.</summary>
[ApiController]
[Route("api/me")]
[Authorize(Roles = Roles.Student)]
public sealed class PerformanceController(AnalyticsService analyticsService) : ControllerBase
{
    /// <summary>My marks and how they change.</summary>
    [HttpGet("performance")]
    public async Task<IActionResult> Performance([FromQuery] int? courseId)
    {
        var me = User.GetUserId();
        var results = await analyticsService.ResultsAsync(me, courseId);
        var (trend, change) = AnalyticsRules.Trend(results.Select(r => r.Percentage).ToList());
        return Ok(
            new
            {
                overallPercentage = results.Count > 0
                    ? Math.Round(results.Average(r => r.Percentage), 1)
                    : (decimal?)null,
                assessmentCount = results.Count,
                trend,
                change,
                history = results.Select(r => new
                {
                    r.ExamId, title = r.Title, r.ExamType, r.CourseId, r.CourseTitle, r.Percentage,
                    r.ReleasedAt,
                }),
                courses = results
                    .GroupBy(r => (r.CourseId, r.CourseTitle))
                    .Select(g => new
                    {
                        courseId = g.Key.CourseId,
                        title = g.Key.CourseTitle,
                        percentage = Math.Round(g.Average(r => r.Percentage), 1),
                        assessmentCount = g.Count(),
                    }),
                note = AnalyticsNote.Note,
            }
        );
    }

    /// <summary>How well I know each topic.</summary>
    [HttpGet("topics")]
    public async Task<IActionResult> Topics([FromQuery] int? courseId, [FromQuery] string? status)
    {
        var topics = await analyticsService.TopicsAsync(User.GetUserId(), courseId);
        return Ok(string.IsNullOrWhiteSpace(status) ? topics : topics.Where(t => t.Status == status));
    }
}
