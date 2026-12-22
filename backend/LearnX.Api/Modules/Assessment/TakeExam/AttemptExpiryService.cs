namespace LearnX.Api.Modules.Assessment;

/// <summary>Every minute, closes attempts whose time ran out (the student closed the browser, lost power, ...).</summary>
public sealed class AttemptExpiryService(IServiceScopeFactory scopes, ILogger<AttemptExpiryService> logger)
    : BackgroundService
{
    /// <summary>Runs every minute while the server is on.</summary>
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        do
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var n = await scope.ServiceProvider.GetRequiredService<AttemptCloser>().FinalizeExpiredAsync();
                if (n > 0)
                    logger.LogInformation("Auto-submitted {Count} expired exam attempts", n);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Auto-submit job failed; will retry in a minute");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
