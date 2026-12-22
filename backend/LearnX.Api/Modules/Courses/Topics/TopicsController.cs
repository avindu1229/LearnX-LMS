namespace LearnX.Api.Modules.Courses;

/// <summary>Topics of a course: list, add and rename.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class TopicsController(CourseAccess access, TopicStore topicStore, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>The topics of a course.</summary>
    [HttpGet("courses/{courseId:int}/topics")]
    public async Task<IActionResult> Topics(int courseId)
    {
        if (!await access.CanViewCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        return Ok(await topicStore.TopicsAsync(courseId, User.IsInRole(Roles.Student)));
    }

    /// <summary>Adds a topic at the end of the course.</summary>
    [HttpPost("courses/{courseId:int}/topics")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> CreateTopic(int courseId, TopicInput input)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO course_topics (course_id, name, description, order_no)
            VALUES (@courseId, @Name, @Description,
                (SELECT COALESCE(max(order_no), 0) + 1 FROM course_topics WHERE course_id = @courseId))
            RETURNING id
            """,
            new
            {
                courseId,
                Name = input.Name.Trim(),
                Description = TextInput.Clean(input.Description),
            }
        );
        return StatusCode(201, await topicStore.TopicAsync(id));
    }

    /// <summary>Saves changes to a topic.</summary>
    [HttpPut("topics/{topicId:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> UpdateTopic(int topicId, TopicInput input)
    {
        var courseId = await access.GetCourseIdForTopicAsync(topicId);
        if (courseId is null || !await access.CanManageCourseAsync(courseId.Value, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE course_topics SET name = @Name, description = @Description WHERE id = @topicId",
            new
            {
                topicId,
                Name = input.Name.Trim(),
                Description = TextInput.Clean(input.Description),
            }
        );
        return Ok(await topicStore.TopicAsync(topicId));
    }
}
