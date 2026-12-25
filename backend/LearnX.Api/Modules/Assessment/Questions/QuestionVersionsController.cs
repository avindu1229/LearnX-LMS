using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>The old versions of a question.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class QuestionVersionsController(QuestionStore questionStore, CourseAccess access, NpgsqlDataSource db)
    : ControllerBase
{
    /// <summary>Every version of this question, newest first.</summary>
    [HttpGet("questions/{id:int}/versions")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Versions(int id)
    {
        var q = await questionStore.LoadAsync(id);
        if (q is null || !await access.IsCourseLecturerAsync(q.CourseId, User.GetUserId()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync(
            """
            SELECT v.version, v.content->>'text' AS text, v.created_at, u.full_name AS created_by
            FROM question_versions v JOIN users u ON u.id = v.created_by WHERE v.question_id = @id
            ORDER BY v.version DESC
            """,
            new { id }
        );
        return Ok(
            rows.Select(r => new
            {
                version = (int)r.version, text = (string?)r.text, createdAt = (DateTime)r.created_at,
                createdBy = (string)r.created_by,
            })
        );
    }
}
