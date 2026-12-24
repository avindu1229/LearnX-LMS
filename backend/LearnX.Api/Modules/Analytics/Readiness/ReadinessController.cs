namespace LearnX.Api.Modules.Analytics;

/// <summary>How ready is the student for one coming exam? A clear formula, not a grade prediction.</summary>
[ApiController]
[Route("api/me")]
[Authorize(Roles = Roles.Student)]
public sealed class ReadinessController(StudentContext studentContext, AnalyticsService analyticsService)
    : ControllerBase
{
    /// <summary>Preparedness for one upcoming exam: a transparent formula, not a grade prediction.</summary>
    [HttpGet("exam-readiness/{examId:int}")]
    public async Task<IActionResult> Readiness(int examId)
    {
        var me = User.GetUserId();
        var exam = (await studentContext.UpcomingExamsAsync(me)).FirstOrDefault(e => e.ExamId == examId);
        if (exam is null)
            return NotFound();
        var settings = await analyticsService.SettingsAsync();
        var topics = (await analyticsService.TopicsAsync(me, exam.CourseId))
            .Where(t => exam.TopicIds.Contains(t.TopicId))
            .ToList();
        var results = await analyticsService.ResultsAsync(me, exam.CourseId);
        var (pa, pc) = await analyticsService.PracticeAsync(me, exam.CourseId);
        var examOutcomes = (await analyticsService.OutcomesAsync(me, exam.CourseId))
            .Where(o => exam.TopicIds.Contains(o.TopicId))
            .ToList();
        decimal? topicPart = examOutcomes.Count > 0 ? AnalyticsRules.Pct(examOutcomes) : null;
        decimal? recentPart = results.Count > 0 ? Math.Round(results.TakeLast(3).Average(r => r.Percentage), 1) : null;
        decimal? practicePart = pa > 0 ? Math.Round(100m * pc / pa, 1) : null;
        var weak = topics.Count(t => t.Status == "WEAK");
        var (readiness, level) = ReadinessRules.Readiness(topicPart, recentPart, practicePart, weak, settings);
        var untested = exam.TopicIds.Length - topics.Count;
        var advice = AdviceFor(topics, untested, hasPractice: practicePart is not null);
        return Ok(
            new
            {
                examId,
                examTitle = exam.Title,
                exam.StartsAt,
                readiness,
                level,
                components = new
                {
                    topicPerformance = topicPart,
                    recentPerformance = recentPart,
                    practicePerformance = practicePart,
                    weakTopicPenalty = weak * settings.WeakPenalty,
                },
                topics,
                advice,
                calculatedAt = DateTime.UtcNow,
                note = "Preparedness indicator, not a prediction of your grade.",
            }
        );
    }

    /// <summary>Short tips for the exam: weak topics first, then untested topics and practice.</summary>
    private static List<string> AdviceFor(List<TopicPerformance> topics, int untested, bool hasPractice)
    {
        var advice = new List<string>();
        foreach (var t in topics.Where(t => t.Status is "WEAK" or "NEEDS_IMPROVEMENT").Take(3))
            advice.Add($"Revise {t.TopicName} ({t.Percentage}%) and do practice questions on it.");
        if (untested > 0)
            advice.Add($"{untested} topic(s) in this exam have no results yet: try practice questions on them.");
        if (!hasPractice)
            advice.Add("Do some practice sets: they raise your readiness and show what to revise.");
        if (advice.Count == 0)
            advice.Add("You look ready. Keep revising with flashcards.");
        return advice;
    }
}
