using LearnX.Api.Common.Engagement;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Gives XP for finishing an exam.</summary>
public sealed class ExamXp(IEngagementService engagement, ILogger<AssessmentStore> logger)
{
    /// <summary>Gives XP for finishing an exam. If this fails, the exam itself is still saved.</summary>
    public async Task GiveExamXpAsync(int attemptId, ClosedAttempt attempt)
    {
        try
        {
            await engagement.RecordActivityAsync(
                attempt.StudentId, LearningActivity.ExamSubmitted, "EXAM_ATTEMPT", attemptId,
                attempt.CourseId
            );
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Engagement failed for attempt {AttemptId}", attemptId);
        }
    }
}
