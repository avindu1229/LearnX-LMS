using System.Threading.Channels;

namespace LearnX.Api.Common.Email;

/// <summary>One email that waits to be sent.</summary>
public sealed record QueuedEmail(string To, string Subject, string Html);

/// <summary>
/// Emails wait here, so a slow mail server never makes a page slow. EmailQueueService sends them.
/// The list is only in memory: emails that were not sent yet are lost when the backend restarts.
/// </summary>
public sealed class EmailQueue
{
    private readonly Channel<QueuedEmail> waiting = Channel.CreateUnbounded<QueuedEmail>();

    /// <summary>Puts one email in the queue. Does not wait.</summary>
    public void Add(QueuedEmail email) => waiting.Writer.TryWrite(email);

    /// <summary>Gives the emails one by one, and waits when there are none.</summary>
    public IAsyncEnumerable<QueuedEmail> ReadAllAsync(CancellationToken stop) => waiting.Reader.ReadAllAsync(stop);
}
