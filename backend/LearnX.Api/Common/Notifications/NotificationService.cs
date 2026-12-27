namespace LearnX.Api.Common.Notifications;

/// <summary>Saves notifications for users, and sends emails. It leaves out kinds that the user switched off.</summary>
public sealed class NotificationService(NpgsqlDataSource db, NotificationEmails emails) : INotificationService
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
        await emails.QueueAsync(conn, ids, request);
    }

    /// <summary>Every student with an ACTIVE enrolment in the course.</summary>
    public async Task NotifyCourseStudentsAsync(int courseId, NotificationRequest request)
    {
        await using var conn = await db.OpenConnectionAsync();
        var students = await conn.QueryAsync<int>(
            "SELECT student_id FROM enrollments WHERE course_id = @courseId AND status = 'ACTIVE'",
            new { courseId }
        );
        await NotifyManyAsync(students, request);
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
                Category = NotificationSql.KnownCategory(r.Category),
                r.ReferenceType,
                r.ReferenceId,
            }
        );
        return p;
    }
}
