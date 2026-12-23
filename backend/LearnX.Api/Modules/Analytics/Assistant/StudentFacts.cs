namespace LearnX.Api.Modules.Analytics;

/// <summary>Writes the student's numbers as short sentences for the AI.</summary>
public sealed class StudentFacts(AnalyticsService analyticsService, StudentContext studentContext)
{
    /// <summary>Collects the student's own numbers as sentences for the AI, and a list of what they are based on.</summary>
    public async Task<(List<string> Facts, List<string> BasedOn)> CollectFactsAsync(int me, int? courseId)
    {
        var results = await analyticsService.ResultsAsync(me, courseId);
        var topics = await analyticsService.TopicsAsync(me, courseId);
        var exams = (await studentContext.UpcomingExamsAsync(me))
            .Where(e => courseId is null || e.CourseId == courseId)
            .Take(3)
            .ToList();
        var facts = new List<string>();
        var basedOn = new List<string>();
        if (results.Count > 0)
        {
            var lines = results.TakeLast(5).Select(r => $"{r.Title} {r.Percentage}% ({r.ReleasedAt:dd MMM})");
            facts.Add("Recent exam results: " + string.Join("; ", lines));
            basedOn.Add($"{results.Count} released results");
        }
        if (topics.Count > 0)
        {
            var lines = topics
                .Take(10)
                .Select(t => $"{t.TopicName} {t.Percentage}% {t.Status.Replace('_', ' ').ToLowerInvariant()}");
            facts.Add("Topic performance: " + string.Join("; ", lines));
            basedOn.Add($"{topics.Count} topics");
        }
        if (exams.Count > 0)
        {
            facts.Add("Upcoming exams: " + string.Join("; ", exams.Select(e => $"{e.Title} on {e.StartsAt:dd MMM}")));
            basedOn.Add($"{exams.Count} upcoming exams");
        }
        if (facts.Count == 0)
            facts.Add("The student has no released exam results yet.");
        return (facts, basedOn);
    }
}
