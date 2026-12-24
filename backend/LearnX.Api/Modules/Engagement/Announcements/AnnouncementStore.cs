using System.Security.Claims;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Reads announcements that a user may see.</summary>
public sealed class AnnouncementStore(NpgsqlDataSource db)
{
    /// <summary>The first part of every announcement query.</summary>
    public const string Select = """
        SELECT a.id, a.course_id, c.title AS course_title, a.title, a.content, a.priority, a.author_id,
            u.full_name AS author_name, a.published_at, a.expires_at
        FROM announcements a JOIN users u ON u.id = a.author_id LEFT JOIN courses c ON c.id = a.course_id
        """;

    /// <summary>Who may see an announcement (the same rule for the list and for one item).</summary>
    public const string Visible = """
         (@role = 'admin'
          OR (@role = 'lecturer' AND (a.course_id IS NULL OR c.lecturer_id = @me))
          OR (@role = 'student' AND (a.expires_at IS NULL OR a.expires_at > now())
              AND (a.course_id IS NULL OR EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = a.course_id
                  AND e.student_id = @me AND e.status = 'ACTIVE'))))
        """;

    /// <summary>One announcement, or null.</summary>
    public async Task<AnnouncementRow?> LoadAsync(int id, ClaimsPrincipal user, bool visibleOnly)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<AnnouncementRow>(
            Select + " WHERE a.id = @id" + (visibleOnly ? " AND" + Visible : ""),
            new { id, me = user.GetUserId(), role = user.GetRole() }
        );
    }

    /// <summary>An admin can change every announcement, a lecturer only their own.</summary>
    public static bool CanEdit(AnnouncementRow a, ClaimsPrincipal user) =>
        user.GetRole() == Roles.Admin || a.AuthorId == user.GetUserId();

    public const string TooEarlyText = "\"Hide after\" must be today or a later day.";

    /// <summary>True when the announcement would be hidden before anybody can see it.</summary>
    public static bool HidesTooEarly(AnnouncementInput input, DateTime publishedAt) =>
        input.ExpiresAt?.ToUniversalTime() <= publishedAt.ToUniversalTime();

    /// <summary>The version that goes to the browser.</summary>
    public static object ToDto(AnnouncementRow a, ClaimsPrincipal user) =>
        new
        {
            a.Id,
            a.CourseId,
            a.CourseTitle,
            a.Title,
            a.Content,
            a.Priority,
            author = new PersonRef(a.AuthorId, a.AuthorName),
            a.PublishedAt,
            a.ExpiresAt,
            canEdit = CanEdit(a, user),
        };
}
