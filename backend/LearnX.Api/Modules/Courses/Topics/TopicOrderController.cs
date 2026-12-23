namespace LearnX.Api.Modules.Courses;

/// <summary>Topics of a course: change their order, or delete one that is empty.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class TopicOrderController(CourseAccess access, NpgsqlDataSource db, TopicStore topicStore)
    : ControllerBase
{
    /// <summary>Saves the new order of the topics.</summary>
    [HttpPut("courses/{courseId:int}/topics/order")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> ReorderTopics(int courseId, TopicOrderInput input)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var existing = (
            await conn.QueryAsync<int>("SELECT id FROM course_topics WHERE course_id = @courseId", new { courseId })
        ).ToHashSet();
        if (
            input.TopicIds.Length != existing.Count
            || !input.TopicIds.All(existing.Contains)
            || input.TopicIds.Distinct().Count() != existing.Count
        )
            return this.Error(400, "Send every topic of the course exactly once, in the new order.");
        await using var tx = await conn.BeginTransactionAsync();
        for (var i = 0; i < input.TopicIds.Length; i++)
            await conn.ExecuteAsync(
                "UPDATE course_topics SET order_no = @n WHERE id = @id",
                new { n = i + 1, id = input.TopicIds[i] },
                tx
            );
        await tx.CommitAsync();
        return NoContent();
    }

    /// <summary>Removes a topic that nothing uses.</summary>
    [HttpDelete("topics/{topicId:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> DeleteTopic(int topicId)
    {
        var courseId = await access.GetCourseIdForTopicAsync(topicId);
        if (courseId is null || !await access.CanManageCourseAsync(courseId.Value, User.GetUserId(), User.GetRole()))
            return NotFound();
        if (await topicStore.TopicInUseAsync(topicId))
            return this.Error(
                409,
                "This topic still has lessons (removed ones count too), questions or flashcards. You can rename it and use it again.",
                ErrorCodes.InUse
            );
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM course_topics WHERE id = @topicId", new { topicId });
        return NoContent();
    }
}
