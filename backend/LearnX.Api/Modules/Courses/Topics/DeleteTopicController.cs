using LearnX.Api.Common.Files;

namespace LearnX.Api.Modules.Courses;

/// <summary>Deletes a topic that has nothing inside.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class DeleteTopicController(CourseAccess access, NpgsqlDataSource db, IFileStorage files) : ControllerBase
{
    /// <summary>DELETE /api/topics/{id}. Lessons that were removed before are deleted for good together with the topic.</summary>
    [HttpDelete("topics/{topicId:int}")]
    public async Task<IActionResult> DeleteTopic(int topicId)
    {
        var courseId = await access.GetCourseIdForTopicAsync(topicId);
        if (courseId is null || !await access.CanManageCourseAsync(courseId.Value, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        // The lock stops a new lesson from coming in at the same moment.
        await conn.ExecuteAsync("SELECT 1 FROM course_topics WHERE id = @topicId FOR UPDATE", new { topicId }, tx);
        var content = await conn.QuerySingleAsync<TopicContent>(TopicContent.CountSql, new { topicId }, tx);
        if (content.Problem() is { } problem)
            return this.Error(409, problem, ErrorCodes.InUse);

        var oldFiles = await conn.QueryAsync<int>(
            "DELETE FROM course_materials WHERE topic_id = @topicId RETURNING COALESCE(file_id, 0)",
            new { topicId },
            tx
        );
        await conn.ExecuteAsync("DELETE FROM course_topics WHERE id = @topicId", new { topicId }, tx);
        await tx.CommitAsync();
        foreach (var fileId in oldFiles.Where(id => id > 0))
            await files.DeleteAsync(fileId);
        return NoContent();
    }
}
