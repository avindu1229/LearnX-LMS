using Dapper;
using Npgsql;

namespace LearnX.Api.Common.Notifications;

/// <summary>
/// Send an in-app notification from any module (owner: M5). Example:
///     await notifications.NotifyAsync(studentId, "Result released", "Your Quiz 1 result is ready.", "/student/results");
/// M5 can later add email or push delivery here without the other modules changing.
/// </summary>
public interface INotificationService
{
    Task NotifyAsync(int userId, string title, string message, string? link = null);
}

public sealed class NotificationService(NpgsqlDataSource db) : INotificationService
{
    public async Task NotifyAsync(int userId, string title, string message, string? link = null)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "INSERT INTO notifications (user_id, title, message, link) VALUES (@userId, @title, @message, @link)",
            new { userId, title, message, link });
    }
}
