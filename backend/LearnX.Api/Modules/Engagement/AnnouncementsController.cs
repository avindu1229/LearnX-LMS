using System.ComponentModel.DataAnnotations;
using Dapper;
using LearnX.Api.Common.Email;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Common.Security;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Engagement;

public sealed record AnnouncementDto(
    long Id,
    int? CourseId,
    string? CourseCode,
    string? CourseTitle,
    int AuthorId,
    string AuthorName,
    string Title,
    string Message,
    DateTime CreatedAt);

public sealed record CreateAnnouncementRequest(
    int? CourseId,
    [Required, MinLength(2), MaxLength(150)] string Title,
    [Required, MinLength(2), MaxLength(2000)] string Message);

[ApiController]
[Route("api/announcements")]
[Authorize]
public sealed class AnnouncementsController(
    NpgsqlDataSource db,
    CourseAccess access,
    INotificationService notifications,
    IEmailSender email) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<AnnouncementDto>> List()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();

        if (User.IsInRole(Roles.Admin))
        {
            return await conn.QueryAsync<AnnouncementDto>("""
                SELECT a.id, a.course_id, c.course_code, c.title AS course_title,
                       a.author_id, u.full_name AS author_name, a.title, a.message, a.created_at
                FROM announcements a
                JOIN users u ON u.id = a.author_id
                LEFT JOIN courses c ON c.id = a.course_id
                ORDER BY a.created_at DESC, a.id DESC
                LIMIT 100
                """);
        }

        if (User.IsInRole(Roles.Lecturer))
        {
            return await conn.QueryAsync<AnnouncementDto>("""
                SELECT a.id, a.course_id, c.course_code, c.title AS course_title,
                       a.author_id, u.full_name AS author_name, a.title, a.message, a.created_at
                FROM announcements a
                JOIN users u ON u.id = a.author_id
                LEFT JOIN courses c ON c.id = a.course_id
                WHERE a.course_id IS NULL OR c.lecturer_id = @me
                ORDER BY a.created_at DESC, a.id DESC
                LIMIT 100
                """, new { me });
        }

        return await conn.QueryAsync<AnnouncementDto>("""
            SELECT a.id, a.course_id, c.course_code, c.title AS course_title,
                   a.author_id, u.full_name AS author_name, a.title, a.message, a.created_at
            FROM announcements a
            JOIN users u ON u.id = a.author_id
            LEFT JOIN courses c ON c.id = a.course_id
            WHERE a.course_id IS NULL
               OR EXISTS (
                   SELECT 1 FROM enrollments e
                   WHERE e.course_id = a.course_id AND e.student_id = @me AND e.status = 'ACTIVE'
               )
            ORDER BY a.created_at DESC, a.id DESC
            LIMIT 100
            """, new { me });
    }

    [HttpPost]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Create([FromBody] CreateAnnouncementRequest req)
    {
        var me = User.GetUserId();
        var isAdmin = User.IsInRole(Roles.Admin);

        if (!isAdmin)
        {
            if (req.CourseId is null or <= 0)
                return BadRequest(new { error = "Lecturers must select a course for the announcement." });
            if (!await access.IsCourseLecturerAsync(req.CourseId.Value, me))
                return Forbid();
        }

        var title = req.Title.Trim();
        var message = req.Message.Trim();

        await using var conn = await db.OpenConnectionAsync();
        string? courseCode = null;
        if (req.CourseId is > 0)
        {
            courseCode = await conn.ExecuteScalarAsync<string?>(
                "SELECT course_code FROM courses WHERE id = @id", new { id = req.CourseId.Value });
            if (courseCode is null) return BadRequest(new { error = "Course not found." });
        }

        var id = await conn.ExecuteScalarAsync<long>("""
            INSERT INTO announcements (course_id, author_id, title, message)
            VALUES (@courseId, @me, @title, @message)
            RETURNING id
            """, new { courseId = req.CourseId is > 0 ? req.CourseId : null, me, title, message });

        var recipients = req.CourseId is > 0
            ? (await conn.QueryAsync<(int Id, string Email, string FullName)>("""
                SELECT u.id, u.email, u.full_name
                FROM enrollments e
                JOIN users u ON u.id = e.student_id
                WHERE e.course_id = @courseId AND e.status = 'ACTIVE' AND u.status = 'ACTIVE'
                """, new { courseId = req.CourseId.Value })).ToList()
            : (await conn.QueryAsync<(int Id, string Email, string FullName)>("""
                SELECT id, email, full_name
                FROM users
                WHERE status = 'ACTIVE' AND id <> @me
                """, new { me })).ToList();

        var notifTitle = courseCode is not null ? $"[{courseCode}] {title}" : title;
        var link = req.CourseId is > 0 ? $"/courses/{req.CourseId}" : "/notifications";

        foreach (var r in recipients)
        {
            await notifications.NotifyAsync(r.Id, notifTitle, message, link);
            await email.SendAsync(r.Email, $"LearnX Announcement: {notifTitle}", $"Hi {r.FullName},\n\n{message}\n\n— LearnX LMS");
        }

        return Ok(new { id, recipientCount = recipients.Count });
    }

    [HttpDelete("{id:long}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Delete(long id)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();

        if (User.IsInRole(Roles.Admin))
        {
            await conn.ExecuteAsync("DELETE FROM announcements WHERE id = @id", new { id });
            return NoContent();
        }

        var rows = await conn.ExecuteAsync("DELETE FROM announcements WHERE id = @id AND author_id = @me", new { id, me });
        return rows == 0 ? Forbid() : NoContent();
    }
}
