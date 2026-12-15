using Dapper;
using Npgsql;

namespace LearnX.Api.Common.Notifications;

/// <summary>
/// A notification with more detail (API_CONTRACT.md §5.3). Category values: see the contract §3.3.
/// Until M5 adds the new columns, only Title, Message and Link are saved; M5 will store the rest.
/// </summary>
public sealed record NotificationRequest(
    string Category,              // e.g. COURSE, EXAM, RESULT, PAYMENT, SYSTEM
    string Title,                 // max 150
    string Message,               // max 1000
    string? Link = null,          // frontend path, e.g. "/courses/12"
    string? ReferenceType = null, // EXAM, RESULT, COURSE, MATERIAL, ANNOUNCEMENT, PAYMENT, BADGE, RECOMMENDATION
    int? ReferenceId = null,
    bool Email = false);          // also email if the user's preference allows (M5)

/// <summary>
/// Send an in-app notification from any module (owner: M5). Example:
///     await notifications.NotifyAsync(studentId, "Result released", "Your Quiz 1 result is ready.", "/student/results");
///     await notifications.NotifyCourseStudentsAsync(courseId, new NotificationRequest("COURSE", "New material", "Week 3 notes were added.", $"/courses/{courseId}"));
/// M5 can later add email or push delivery here without the other modules changing.
/// </summary>
public interface INotificationService
{
    Task NotifyAsync(int userId, string title, string message, string? link = null);
    Task NotifyAsync(int userId, NotificationRequest request);
    Task NotifyManyAsync(IEnumerable<int> userIds, NotificationRequest request);
    /// <summary>Every student with an ACTIVE enrolment in the course.</summary>
    Task NotifyCourseStudentsAsync(int courseId, NotificationRequest request);
}

/// <summary>
/// Basic version. The three NotificationRequest overloads were added by the team lead in Phase 1 and simply
/// forward to the basic insert; M5 replaces them with categories, preferences and email.
/// </summary>
public sealed class NotificationService(NpgsqlDataSource db) : INotificationService
{
    public async Task NotifyAsync(int userId, string title, string message, string? link = null)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "INSERT INTO notifications (user_id, title, message, link) VALUES (@userId, @title, @message, @link)",
            new { userId, title, message, link });
    }

    public Task NotifyAsync(int userId, NotificationRequest request) => NotifyManyAsync([userId], request);

    public async Task NotifyManyAsync(IEnumerable<int> userIds, NotificationRequest request)
    {
        var ids = userIds.Distinct().ToArray();
        if (ids.Length == 0) return;
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("""
            INSERT INTO notifications (user_id, title, message, link)
            SELECT id, @Title, @Message, @Link FROM unnest(@ids) AS id
            """, new { ids, request.Title, request.Message, request.Link });
    }

    public async Task NotifyCourseStudentsAsync(int courseId, NotificationRequest request)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("""
            INSERT INTO notifications (user_id, title, message, link)
            SELECT student_id, @Title, @Message, @Link FROM enrollments WHERE course_id = @courseId AND status = 'ACTIVE'
            """, new { courseId, request.Title, request.Message, request.Link });
    }
}
