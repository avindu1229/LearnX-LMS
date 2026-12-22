using LearnX.Api.Common.Events;

namespace LearnX.Api.Modules.Analytics;

/// <summary>When M3 releases results, refresh the recommendations of those students (Module 4 listens to the event).</summary>
public sealed class AnalyticsOnResults(RecommendationSync recommendationSync, ILogger<AnalyticsOnResults> logger)
    : IResultsReleasedHandler
{
    /// <summary>New results mean new recommendations for these students.</summary>
    public async Task HandleAsync(ResultsReleased e)
    {
        foreach (var studentId in e.StudentIds)
        {
            try
            {
                await recommendationSync.SyncRecommendationsAsync(studentId);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Recommendations refresh failed for a student after exam {ExamId}", e.ExamId);
            }
        }
    }
}
