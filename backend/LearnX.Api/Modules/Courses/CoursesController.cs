using LearnX.Api.Common.Security;
using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Courses;

public sealed class CourseSummary
{
    public int Id { get; init; }
    public string CourseCode { get; init; } = "";
    public string Title { get; init; } = "";
    public string SubjectName { get; init; } = "";
    public string LecturerName { get; init; } = "";
    public string Status { get; init; } = "";
    public decimal PriceLkr { get; init; }
}

/// <summary>
/// Module 2 starter (owner: M2). Shows the pattern every module follows:
/// [Authorize] with roles, user id from User.GetUserId(), SQL scoped to that user.
/// Replace / extend this with the real course features.
/// </summary>
[ApiController]
[Route("api/courses")]
[Authorize]
public sealed class CoursesController(NpgsqlDataSource db) : ControllerBase
{
    /// <summary>"My courses": a student's ACTIVE enrolments, or the courses a lecturer teaches.</summary>
    [HttpGet("mine")]
    [Authorize(Roles = Roles.StudentOrLecturer)]
    public async Task<IEnumerable<CourseSummary>> Mine()
    {
        var me = User.GetUserId();
        var filter = User.IsInRole(Roles.Lecturer)
            ? "c.lecturer_id = @me"
            : "EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.student_id = @me AND e.status = 'ACTIVE')";

        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<CourseSummary>($"""
            SELECT c.id, c.course_code, c.title, s.name AS subject_name, u.full_name AS lecturer_name, c.status, c.price_lkr
            FROM courses c
            JOIN subjects s ON s.id = c.subject_id
            JOIN users u ON u.id = c.lecturer_id
            WHERE {filter}
            ORDER BY c.title
            """, new { me });
    }
}
