namespace LearnX.Api.Modules.Assessment;

/// <summary>The student's own results. Only RELEASED results can be opened.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Student)]
public sealed class StudentResultsController(NpgsqlDataSource db) : ControllerBase
{
    /// <summary>My released results.</summary>
    [HttpGet("me/results")]
    public async Task<IActionResult> MyResults([FromQuery] int? courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync(
            """
            SELECT r.id, e.id AS exam_id, e.title AS exam_title, c.title AS course_title, e.course_id, r.score,
                r.total_marks, r.percentage, e.pass_percentage, r.released_at
            FROM results r JOIN exam_attempts a ON a.id = r.attempt_id JOIN exams e ON e.id = a.exam_id
            JOIN courses c ON c.id = e.course_id
            WHERE a.student_id = @me AND r.status = 'RELEASED'
              AND (@courseId::int IS NULL OR e.course_id = @courseId)
            ORDER BY r.released_at DESC
            """,
            new { me = User.GetUserId(), courseId }
        );
        return Ok(
            rows.Select(r => new
            {
                id = (int)r.id,
                examId = (int)r.exam_id,
                examTitle = (string)r.exam_title,
                courseTitle = (string)r.course_title,
                courseId = (int)r.course_id,
                score = (decimal)r.score,
                totalMarks = (decimal)r.total_marks,
                percentage = (decimal)r.percentage,
                passed = r.pass_percentage is null ? (bool?)null : (decimal)r.percentage >= (decimal)r.pass_percentage,
                releasedAt = (DateTime)r.released_at,
            })
        );
    }
}
