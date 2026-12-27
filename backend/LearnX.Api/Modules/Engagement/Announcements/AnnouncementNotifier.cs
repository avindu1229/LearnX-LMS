using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Tells the readers about a new or changed announcement.</summary>
public sealed class AnnouncementNotifier(NpgsqlDataSource db, INotificationService notifications)
{
    /// <summary>
    /// The readers: for a course its ACTIVE students and its lecturer, otherwise everybody.
    /// Never the person who wrote or changed it.
    /// </summary>
    private const string ReadersSql = """
        SELECT u.id FROM users u WHERE u.status = 'ACTIVE' AND u.id <> @me AND (
            @courseId::int IS NULL
            OR EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = @courseId AND e.student_id = u.id
                AND e.status = 'ACTIVE')
            OR EXISTS (SELECT 1 FROM courses c WHERE c.id = @courseId AND c.lecturer_id = u.id))
        """;

    /// <summary>Sends the notification. Important and urgent ones also go by email when the author wants that.</summary>
    public async Task TellAsync(int id, AnnouncementInput input, int me, bool changed)
    {
        await using var conn = await db.OpenConnectionAsync();
        var readers = await conn.QueryAsync<int>(ReadersSql, new { courseId = input.CourseId, me });
        var request = new NotificationRequest(
            "ANNOUNCEMENT",
            Heading(input.Priority, changed),
            input.Title.Trim(),
            "/announcements",
            "ANNOUNCEMENT",
            id,
            Email: input.SendEmail && input.Priority != "NORMAL"
        );
        await notifications.NotifyManyAsync(readers, request);
    }

    /// <summary>For example "New announcement", "Urgent announcement" or "Urgent announcement updated".</summary>
    public static string Heading(string priority, bool changed)
    {
        if (priority == "NORMAL")
            return changed ? "Announcement updated" : "New announcement";
        var name = $"{priority[0]}{priority[1..].ToLowerInvariant()} announcement";
        return changed ? $"{name} updated" : name;
    }
}
