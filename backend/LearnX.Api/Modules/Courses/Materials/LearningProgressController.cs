using LearnX.Api.Common.Engagement;

namespace LearnX.Api.Modules.Courses;

/// <summary>Student progress: mark a material as finished, and "continue learning".</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class LearningProgressController(
    MaterialAccess materialAccess, NpgsqlDataSource db, IEngagementService engagement
) : ControllerBase
{
    /// <summary>The student marks a material as done.</summary>
    [HttpPost("materials/{id:int}/complete")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Complete(int id)
    {
        var row = await materialAccess.LoadForViewAsync(id, User);
        if (row is null)
            return NotFound();
        var me = User.GetUserId();
        await using (var conn = await db.OpenConnectionAsync())
            await conn.ExecuteAsync(
                """
                INSERT INTO material_progress (student_id, material_id, last_opened_at, completed_at)
                VALUES (@me, @id, now(), now())
                ON CONFLICT (student_id, material_id) DO UPDATE
                SET completed_at = COALESCE(material_progress.completed_at, now()), last_opened_at = now()
                """,
                new { me, id }
            );
        await engagement.RecordActivityAsync(me, LearningActivity.LessonCompleted, "MATERIAL", id, row.CourseId);
        return NoContent();
    }

    /// <summary>Continue learning: the 5 most recently opened materials and how far the student is in each course.</summary>
    [HttpGet("me/learning/continue")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Continue()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync(
            """
            SELECT m.id AS material_id, m.title, m.kind, c.id AS course_id, c.title AS course_title,
                t.name AS topic_name, p.last_opened_at,
                (SELECT round(100.0 * count(*) FILTER (WHERE p2.completed_at IS NOT NULL) / NULLIF(count(m2.id),
                0))::int
                      FROM course_materials m2
                      LEFT JOIN material_progress p2 ON p2.material_id = m2.id AND p2.student_id = @me
                      WHERE m2.course_id = c.id AND m2.status = 'PUBLISHED'
                        AND can_open_topic(@me, m2.topic_id)) AS progress
            FROM material_progress p
            JOIN course_materials m ON m.id = p.material_id AND m.status = 'PUBLISHED'
            JOIN courses c ON c.id = m.course_id
            JOIN course_topics t ON t.id = m.topic_id
            JOIN enrollments e ON e.course_id = c.id AND e.student_id = @me AND e.status = 'ACTIVE'
            WHERE p.student_id = @me AND can_open_topic(@me, m.topic_id)
            ORDER BY p.last_opened_at DESC LIMIT 5
            """,
            new { me }
        );
        return Ok(
            rows.Select(r => new
            {
                materialId = (int)r.material_id,
                title = (string)r.title,
                kind = (string)r.kind,
                courseId = (int)r.course_id,
                courseTitle = (string)r.course_title,
                topicName = (string)r.topic_name,
                lastOpenedAt = (DateTime)r.last_opened_at,
                progress = (int?)r.progress ?? 0,
            })
        );
    }
}
