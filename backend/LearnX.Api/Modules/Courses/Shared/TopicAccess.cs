namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Who may open the lessons of one topic (owner: M2).
/// A student needs the topic's month, or the whole course. The rule itself is can_open_topic in the database.
/// </summary>
public sealed class TopicAccess(CourseAccess access, NpgsqlDataSource db)
{
    /// <summary>True if this user may open the topic. An unknown topic is never open.</summary>
    public async Task<bool> CanOpenAsync(int topicId, int userId, string role)
    {
        var courseId = await access.GetCourseIdForTopicAsync(topicId);
        if (courseId is null || !await access.CanViewCourseAsync(courseId.Value, userId, role))
            return false;
        if (role != Roles.Student)
            return true;
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>("SELECT can_open_topic(@userId, @topicId)", new { userId, topicId });
    }
}
