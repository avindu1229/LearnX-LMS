namespace LearnX.Api.Common.Notifications;

/// <summary>Saves notifications for users. It leaves out kinds that the user switched off.</summary>
public sealed class NotificationService(NpgsqlDataSource db) : INotificationService
{
    public Task NotifyAsync(int userId, string title, string message, string? link = null) =>
        NotifyManyAsync([userId], new NotificationRequest("SYSTEM", title, message, link));

    public Task NotifyAsync(int userId, NotificationRequest request) => NotifyManyAsync([userId], request);

    /// <summary>Sends the same notification to many users.</summary>
    public async Task NotifyManyAsync(IEnumerable<int> userIds, NotificationRequest request)
    {
        var ids = userIds.Distinct().ToArray();
        if (ids.Length == 0)
            return;
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            NotificationSql.Insert + " FROM unnest(@ids) AS u(id)" + NotificationSql.Allowed,
            Params(request, new { ids })
        );
    }

    /// <summary>Every student with an ACTIVE enrolment in the course.</summary>
    public async Task NotifyCourseStudentsAsync(int courseId, NotificationRequest request)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            NotificationSql.Insert
                + " FROM (SELECT student_id AS id FROM enrollments WHERE course_id = @courseId AND status = 'ACTIVE') u"
                + NotificationSql.Allowed,
            Params(request, new { courseId })
        );
    }

    /// <summary>Puts the notification's values together for the SQL.</summary>
    private static DynamicParameters Params(NotificationRequest r, object extra)
    {
        var p = new DynamicParameters(extra);
        p.AddDynamicParams(
            new
            {
                r.Title,
                r.Message,
                r.Link,
                Category = NotificationSql.Categories.Contains(r.Category) ? r.Category : "SYSTEM",
                r.ReferenceType,
                r.ReferenceId,
            }
        );
        return p;
    }
}
