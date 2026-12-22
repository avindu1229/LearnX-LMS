using System.ComponentModel.DataAnnotations;
using Dapper;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Engagement;

public sealed record AnnouncementInput(
    int? CourseId,
    [Required, StringLength(150, MinimumLength = 3)] string Title,
    [Required, StringLength(5000, MinimumLength = 3)] string Content,
    [Required, RegularExpression("^(NORMAL|IMPORTANT|URGENT)$")] string Priority,
    DateTime? ExpiresAt,
    bool SendEmail
);

public sealed class AnnouncementRow
{
    public int Id { get; init; }
    public int? CourseId { get; init; }
    public string? CourseTitle { get; init; }
    public string Title { get; init; } = "";
    public string Content { get; init; } = "";
    public string Priority { get; init; } = "";
    public int AuthorId { get; init; }
    public string AuthorName { get; init; } = "";
    public DateTime PublishedAt { get; init; }
    public DateTime? ExpiresAt { get; init; }
}

/// <summary>
/// Module 5: announcements (API_CONTRACT.md §10.3). A lecturer posts to their own courses; an admin posts to any course
/// or to everyone (no course). Students see their ACTIVE courses plus platform-wide posts that have not expired.
/// </summary>
[ApiController]
[Route("api/announcements")]
[Authorize]
public sealed class AnnouncementsController(
    NpgsqlDataSource db, CourseAccess access, INotificationService notifications
) : ControllerBase
{
    private const string Select = """
        SELECT a.id, a.course_id, c.title AS course_title, a.title, a.content, a.priority, a.author_id, u.full_name AS author_name, a.published_at, a.expires_at
        FROM announcements a JOIN users u ON u.id = a.author_id LEFT JOIN courses c ON c.id = a.course_id
        """;

    /// <summary>Who may see an announcement (the same rule for the list and for one item).</summary>
    private const string Visible = """
         (@role = 'admin'
          OR (@role = 'lecturer' AND (a.course_id IS NULL OR c.lecturer_id = @me))
          OR (@role = 'student' AND (a.expires_at IS NULL OR a.expires_at > now())
              AND (a.course_id IS NULL OR EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = a.course_id AND e.student_id = @me AND e.status = 'ACTIVE'))))
        """;

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] int? courseId, [FromQuery] PageQuery paging)
    {
        var p = new { me = User.GetUserId(), role = User.GetRole(), courseId, paging.Limit, paging.Offset };
        var where = " WHERE" + Visible + " AND (@courseId::int IS NULL OR a.course_id = @courseId)";
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>(
            "SELECT count(*)::int FROM announcements a LEFT JOIN courses c ON c.id = a.course_id" + where,
            p
        );
        var rows = (
            await conn.QueryAsync<AnnouncementRow>(
                Select + where + " ORDER BY a.published_at DESC, a.id DESC LIMIT @Limit OFFSET @Offset",
                p
            )
        ).AsList();
        return Ok(paging.ToResult(rows.Select(ToDto).ToList(), total));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var row = await LoadAsync(id, visibleOnly: true);
        return row is null ? NotFound() : Ok(ToDto(row));
    }

    [HttpPost]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Create(AnnouncementInput input)
    {
        if (await CheckTargetAsync(input) is { } problem)
            return problem;
        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO announcements (course_id, author_id, title, content, priority, expires_at)
            VALUES (@CourseId, @me, @title, @content, @Priority, @expires) RETURNING id
            """,
            new
            {
                input.CourseId, me = User.GetUserId(), title = input.Title.Trim(),
                content = input.Content.Trim(), input.Priority,
                expires = input.ExpiresAt?.ToUniversalTime(),
            }
        );
        var request = new NotificationRequest(
            "ANNOUNCEMENT",
            input.Priority == "NORMAL"
                ? "New announcement"
                : $"{input.Priority[0]}{input.Priority[1..].ToLowerInvariant()} announcement",
            input.Title.Trim(),
            "/announcements",
            "ANNOUNCEMENT",
            id,
            Email: input.SendEmail && input.Priority != "NORMAL"
        );
        if (input.CourseId is { } cid)
            await notifications.NotifyCourseStudentsAsync(cid, request);
        else
        {
            var everyone = await conn.QueryAsync<int>(
                "SELECT id FROM users WHERE status = 'ACTIVE' AND id <> @me",
                new { me = User.GetUserId() }
            );
            await notifications.NotifyManyAsync(everyone, request);
        }
        return StatusCode(201, ToDto((await LoadAsync(id, false))!));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Update(int id, AnnouncementInput input)
    {
        var row = await LoadAsync(id, false);
        if (row is null || !CanEdit(row))
            return NotFound();
        if (input.CourseId != row.CourseId)
            return this.Error(400, "The course of an announcement cannot change. Post a new one instead.");
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE announcements SET title = @title, content = @content, priority = @Priority, expires_at = @expires, updated_at = now() WHERE id = @id",
            new
            {
                id, title = input.Title.Trim(), content = input.Content.Trim(), input.Priority,
                expires = input.ExpiresAt?.ToUniversalTime(),
            }
        );
        return Ok(ToDto((await LoadAsync(id, false))!));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Delete(int id)
    {
        var row = await LoadAsync(id, false);
        if (row is null || !CanEdit(row))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM announcements WHERE id = @id", new { id });
        return NoContent();
    }

    private async Task<IActionResult?> CheckTargetAsync(AnnouncementInput input)
    {
        var role = User.GetRole();
        if (input.CourseId is null)
            return role == Roles.Admin ? null : this.Error(400, "Choose one of your courses.");
        if (role == Roles.Admin)
            return await access.CanManageCourseAsync(input.CourseId.Value, User.GetUserId(), role) ? null : NotFound();
        return await access.IsCourseLecturerAsync(input.CourseId.Value, User.GetUserId()) ? null : NotFound();
    }

    private async Task<AnnouncementRow?> LoadAsync(int id, bool visibleOnly)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<AnnouncementRow>(
            Select + " WHERE a.id = @id" + (visibleOnly ? " AND" + Visible : ""),
            new { id, me = User.GetUserId(), role = User.GetRole() }
        );
    }

    private bool CanEdit(AnnouncementRow a) => User.GetRole() == Roles.Admin || a.AuthorId == User.GetUserId();

    private object ToDto(AnnouncementRow a) =>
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
            canEdit = CanEdit(a),
        };
}
