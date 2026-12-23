using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Topic scores of the class, and the class average over time.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class ClassTopicsController(CourseAccess access, NpgsqlDataSource db, ClassTopicReader classTopicReader)
    : ControllerBase
{
    /// <summary>How well the class knows each topic.</summary>
    [HttpGet("lecturer/courses/{courseId:int}/topics")]
    public async Task<IActionResult> Topics(int courseId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        return Ok(await classTopicReader.TopicSummaryAsync(conn, courseId));
    }

    /// <summary>The class average for each exam.</summary>
    [HttpGet("lecturer/courses/{courseId:int}/progress")]
    public async Task<IActionResult> Progress(int courseId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var points = await conn.QueryAsync<(DateTime Date, decimal Avg)>(
            """
            SELECT date_trunc('day', released_at), round(avg(percentage), 1) FROM v_exam_results
            WHERE course_id = @courseId
            GROUP BY 1 ORDER BY 1
            """,
            new { courseId }
        );
        return Ok(new { points = points.Select(p => new { date = p.Date, classAverage = p.Avg }) });
    }
}
