using Dapper;
using Npgsql;

namespace LearnX.Api.Common.Notifications;

/// <summary>
/// A notification with more detail (API_CONTRACT.md §5.3). Category values: see the contract §3.3.
/// Until M5 adds the new columns, only Title, Message and Link are saved; M5 will store the rest.
/// </summary>
public sealed record NotificationRequest(
    string Category, // e.g. COURSE, EXAM, RESULT, PAYMENT, SYSTEM
    string Title, // max 150
    string Message, // max 1000
    string? Link = null, // frontend path, e.g. "/courses/12"
    string? ReferenceType = null, // EXAM, RESULT, COURSE, MATERIAL, ANNOUNCEMENT, PAYMENT, BADGE, RECOMMENDATION
    int? ReferenceId = null,
    bool Email = false
); // also email if the user's preference allows (M5)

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
/// Module 5 version: saves the category and reference, and skips users who turned that category off
/// (SECURITY can never be turned off). Email delivery is planned for later; Email=true is accepted and ignored for now.
/// </summary>
public sealed class NotificationService(NpgsqlDataSource db) : INotificationService
{
    public static readonly string[] Categories =
    [
        "EXAM", "RESULT", "COURSE", "MATERIAL", "RECOMMENDATION", "ACHIEVEMENT", "ANNOUNCEMENT",
        "SYSTEM", "SECURITY", "PAYMENT",
    ];

    public Task NotifyAsync(int userId, string title, string message, string? link = null) =>
        NotifyManyAsync([userId], new NotificationRequest("SYSTEM", title, message, link));

    public Task NotifyAsync(int userId, NotificationRequest request) => NotifyManyAsync([userId], request);

    public async Task NotifyManyAsync(IEnumerable<int> userIds, NotificationRequest request)
    {
        var ids = userIds.Distinct().ToArray();
        if (ids.Length == 0)
            return;
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(Insert + " FROM unnest(@ids) AS u(id)" + Allowed, Params(request, new { ids }));
    }

    /// <summary>Every student with an ACTIVE enrolment in the course.</summary>
    public async Task NotifyCourseStudentsAsync(int courseId, NotificationRequest request)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            Insert
                + " FROM (SELECT student_id AS id FROM enrollments WHERE course_id = @courseId AND status = 'ACTIVE') u"
                + Allowed,
            Params(request, new { courseId })
        );
    }

    private const string Insert = """
        INSERT INTO notifications (user_id, title, message, link, category, reference_type, reference_id)
        SELECT u.id, left(@Title, 150), left(@Message, 1000), @Link, @Category, @ReferenceType, @ReferenceId
        """;

    /// <summary>Skip users who switched this category off in their preferences (SECURITY always goes through).</summary>
    private const string Allowed = """
         WHERE @Category = 'SECURITY' OR NOT EXISTS (SELECT 1 FROM notification_preferences p
                                                     WHERE p.user_id = u.id AND p.category = @Category AND NOT p.in_app_enabled)
        """;

    private static DynamicParameters Params(NotificationRequest r, object extra)
    {
        var p = new DynamicParameters(extra);
        p.AddDynamicParams(
            new
            {
                r.Title,
                r.Message,
                r.Link,
                Category = Categories.Contains(r.Category) ? r.Category : "SYSTEM",
                r.ReferenceType,
                r.ReferenceId,
            }
        );
        return p;
    }
}
