namespace LearnX.Api.Common.Notifications;

/// <summary>The SQL for new notifications, and the kinds of notifications that exist.</summary>
public static class NotificationSql
{
    /// <summary>All kinds of notifications.</summary>
    public static readonly string[] Categories =
    [
        "EXAM", "RESULT", "COURSE", "MATERIAL", "RECOMMENDATION", "ACHIEVEMENT", "ANNOUNCEMENT",
        "SYSTEM", "SECURITY", "PAYMENT",
    ];

    /// <summary>These kinds also come by email, until the user switches that off.</summary>
    public static readonly string[] EmailByDefault = ["EXAM", "RESULT", "PAYMENT", "SECURITY", "ANNOUNCEMENT"];

    /// <summary>An unknown kind is saved as SYSTEM.</summary>
    public static string KnownCategory(string category) => Categories.Contains(category) ? category : "SYSTEM";

    /// <summary>Adds one row for every user in "u".</summary>
    public const string Insert = """
        INSERT INTO notifications (user_id, title, message, link, category, reference_type, reference_id)
        SELECT u.id, left(@Title, 150), left(@Message, 1000), @Link, @Category, @ReferenceType, @ReferenceId
        """;

    /// <summary>Skip users who switched this category off in their preferences (SECURITY always goes through).</summary>
    public const string Allowed = """
         WHERE @Category = 'SECURITY' OR NOT EXISTS (SELECT 1 FROM notification_preferences p
                                                     WHERE p.user_id = u.id AND p.category = @Category
                                                       AND NOT p.in_app_enabled)
        """;
}
