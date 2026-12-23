using LearnX.Api.Common.Events;

namespace LearnX.Api.Modules.Engagement;

/// <summary>When results are released, checks the badges that depend on results (Quiz Master, Improving Student).</summary>
public sealed class EngagementOnResults(NpgsqlDataSource db, BadgeService badges, ILogger<EngagementOnResults> logger)
    : IResultsReleasedHandler
{
    /// <summary>Runs for every student of the exam. If it fails for one student, the others still get their badges.</summary>
    public async Task HandleAsync(ResultsReleased e)
    {
        await using var conn = await db.OpenConnectionAsync();
        foreach (var studentId in e.StudentIds)
        {
            try
            {
                await badges.CheckBadgesAsync(conn, studentId);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Badge check failed after exam {ExamId}", e.ExamId);
            }
        }
    }
}
