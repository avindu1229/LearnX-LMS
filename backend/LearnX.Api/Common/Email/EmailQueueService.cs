namespace LearnX.Api.Common.Email;

/// <summary>Runs in the background and sends the emails of the queue, one after another.</summary>
public sealed class EmailQueueService(EmailQueue queue, IServiceScopeFactory scopes, ILogger<EmailQueueService> logger)
    : BackgroundService
{
    /// <summary>Sends until the backend stops. One bad email never stops the others.</summary>
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var email in queue.ReadAllAsync(stoppingToken))
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var sender = scope.ServiceProvider.GetRequiredService<IEmailSender>();
                await sender.SendAsync(email.To, email.Subject, email.Html, html: true);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Could not send the email \"{Subject}\"", email.Subject);
            }
        }
    }
}
