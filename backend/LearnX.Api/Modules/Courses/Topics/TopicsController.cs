namespace LearnX.Api.Modules.Courses;

/// <summary>Topics of a course: list, add and rename.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class TopicsController(CourseAccess access, TopicStore topicStore, PackageStore packageStore, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>The topics of a course.</summary>
    [HttpGet("courses/{courseId:int}/topics")]
    public async Task<IActionResult> Topics(int courseId)
    {
        if (!await access.CanViewCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        return Ok(await topicStore.TopicsAsync(courseId, User.IsInRole(Roles.Student) ? User.GetUserId() : null));
    }

    /// <summary>Adds a topic at the end of the course.</summary>
    [HttpPost("courses/{courseId:int}/topics")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> CreateTopic(int courseId, TopicInput input)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        if (!await IsMonthRightAsync(courseId, input))
            return this.Error(400, "Choose a package of this course and a month, or none of them.");
        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO course_topics (course_id, name, description, package_id, period, order_no)
            VALUES (@courseId, @Name, @Description, @PackageId, @Period,
                (SELECT COALESCE(max(order_no), 0) + 1 FROM course_topics WHERE course_id = @courseId))
            RETURNING id
            """,
            new
            {
                courseId,
                Name = input.Name.Trim(),
                Description = TextInput.Clean(input.Description),
                input.PackageId,
                input.Period,
            }
        );
        return StatusCode(201, await topicStore.TopicAsync(id));
    }

    /// <summary>Saves changes to a topic.</summary>
    [HttpPut("topics/{topicId:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> UpdateTopic(int topicId, TopicInput input)
    {
        var courseId = await access.GetCourseIdForTopicAsync(topicId);
        if (courseId is null || !await access.CanManageCourseAsync(courseId.Value, User.GetUserId(), User.GetRole()))
            return NotFound();
        if (!await IsMonthRightAsync(courseId.Value, input))
            return this.Error(400, "Choose a package of this course and a month, or none of them.");
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE course_topics SET name = @Name, description = @Description, package_id = @PackageId,
                period = @Period
            WHERE id = @topicId
            """,
            new
            {
                topicId,
                Name = input.Name.Trim(),
                Description = TextInput.Clean(input.Description),
                input.PackageId,
                input.Period,
            }
        );
        return Ok(await topicStore.TopicAsync(topicId));
    }

    /// <summary>A topic has a package of its own course and a month, or none of the two.</summary>
    private async Task<bool> IsMonthRightAsync(int courseId, TopicInput input)
    {
        if (input.PackageId is not int packageId)
            return input.Period is null;
        return input.Period is not null && (await packageStore.PackageAsync(packageId))?.CourseId == courseId;
    }
}
