namespace LearnX.Api.Common.Events;

/// <summary>
/// "Exam results were released" (sent by M3 after its database transaction commits).
/// M4 listens to recalculate analytics; M5 listens to give badges.
/// </summary>
public sealed record ResultsReleased(
    int ExamId, int CourseId, IReadOnlyList<int> StudentIds, IReadOnlyList<int> ResultIds
);

/// <summary>
/// Implement this in your module to react to released results, then register it in your module's list (such as EngagementModule.cs):
///     builder.Services.AddScoped&lt;IResultsReleasedHandler, MyHandler&gt;();
/// A handler must catch its own errors so one module cannot break another.
/// </summary>
public interface IResultsReleasedHandler
{
    /// <summary>Runs when a lecturer releases exam results.</summary>
    Task HandleAsync(ResultsReleased e);
}

/// <summary>
/// What M3 calls: runs every registered handler one after another. If one handler fails, the error is
/// logged and the others still run (extra safety on top of each handler catching its own errors).
///     await events.PublishAsync(new ResultsReleased(examId, courseId, studentIds, resultIds));
/// </summary>
public sealed class ResultsReleasedPublisher(
    IEnumerable<IResultsReleasedHandler> handlers, ILogger<ResultsReleasedPublisher> logger
)
{
    /// <summary>Tells every handler. If one of them fails, the others still run.</summary>
    public async Task PublishAsync(ResultsReleased e)
    {
        foreach (var handler in handlers)
        {
            try
            {
                await handler.HandleAsync(e);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "{Handler} failed for exam {ExamId}", handler.GetType().Name, e.ExamId);
            }
        }
    }
}
