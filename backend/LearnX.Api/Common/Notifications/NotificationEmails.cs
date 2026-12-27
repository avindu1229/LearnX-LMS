using LearnX.Api.Common.Email;

namespace LearnX.Api.Common.Notifications;

/// <summary>Sends a notification by email too, to the users who want emails of that kind.</summary>
public sealed class NotificationEmails(EmailQueue queue, IConfiguration config)
{
    /// <summary>
    /// The user's own choice wins. Without a choice, the usual setting of the kind counts.
    /// SECURITY emails cannot be switched off.
    /// </summary>
    private const string RecipientsSql = """
        SELECT u.email FROM users u
        LEFT JOIN notification_preferences p ON p.user_id = u.id AND p.category = @category
        WHERE u.id = ANY(@ids) AND u.status = 'ACTIVE'
          AND (@category = 'SECURITY' OR COALESCE(p.email_enabled, @usual))
        """;

    /// <summary>Puts one email for each user in the queue. Every user gets an own email, so nobody sees other addresses.</summary>
    public async Task QueueAsync(NpgsqlConnection conn, int[] ids, NotificationRequest request)
    {
        if (!request.Email || ids.Length == 0)
            return;
        var category = NotificationSql.KnownCategory(request.Category);
        var usual = NotificationSql.EmailByDefault.Contains(category);
        var addresses = await conn.QueryAsync<string>(RecipientsSql, new { ids, category, usual });

        var subject = EmailTemplates.Subject(request.Title);
        var baseUrl = config["APP_BASE_URL"] ?? "http://localhost:3000";
        var html = EmailTemplates.Notification(request.Title, request.Message, request.Link, baseUrl);
        foreach (var address in addresses)
            queue.Add(new QueuedEmail(address, subject, html));
    }
}
