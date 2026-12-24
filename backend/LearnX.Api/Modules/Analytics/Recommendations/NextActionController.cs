namespace LearnX.Api.Modules.Analytics;

/// <summary>"What should I study now?": the one most useful next step.</summary>
[ApiController]
[Route("api/me")]
[Authorize(Roles = Roles.Student)]
public sealed class NextActionController(
    RecommendationSync recommendationSync, RecommendationReader recommendationReader,
    AnalyticsService analyticsService, StudentContext studentContext
) : ControllerBase
{
    /// <summary>"What should I study now?": the single most useful next step, with links.</summary>
    [HttpGet("next-action")]
    public async Task<IActionResult> NextAction([FromQuery] int? courseId)
    {
        var me = User.GetUserId();
        await recommendationSync.SyncRecommendationsAsync(me);
        var top = (await recommendationReader.LoadAsync(me, courseId, "NEW", null)).FirstOrDefault();
        if (top is null)
            return Ok(new { action = (object?)null });
        var topics = await analyticsService.TopicsAsync(me, top.CourseId);
        var perf = topics.FirstOrDefault(t => t.TopicId == top.TopicId);
        var upcoming = (await studentContext.UpcomingExamsAsync(me)).FirstOrDefault(e =>
            e.TopicIds.Contains(top.TopicId)
        );
        var reasons = new List<string> { top.Reason };
        if (upcoming is not null)
            reasons.Add($"\"{upcoming.Title}\" covers this topic ({upcoming.StartsAt:dd MMM}).");
        return Ok(
            new
            {
                action = new
                {
                    top.CourseId,
                    top.TopicId,
                    top.TopicName,
                    percentage = perf?.Percentage,
                    top.Priority,
                    reasons,
                    steps = StepsFor(top.CourseId, top.TopicId),
                },
            }
        );
    }

    /// <summary>The four study steps for a topic. Each one links to the page where the student can do it.</summary>
    private static object[] StepsFor(int courseId, int topicId) =>
        [
            Step("READ", "Read the topic notes", $"/courses/{courseId}"),
            Step("ASK_TUTOR", "Ask the AI tutor what is unclear", $"/ask-my-course?course={courseId}"),
            Step("PRACTICE", "Do 5 practice questions", $"/practice?course={courseId}&topic={topicId}"),
            Step("FLASHCARDS", "Review flashcards", "/flashcards"),
        ];

    /// <summary>One step of the next action.</summary>
    private static object Step(string kind, string label, string link) =>
        new { kind, label, link };
}
