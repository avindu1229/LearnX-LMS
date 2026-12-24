using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Courses;

/// <summary>Sends news only to the students who can open the month. Others do not get a message they cannot use.</summary>
public sealed class MonthNotifier(NpgsqlDataSource db, INotificationService notifications)
{
    /// <summary>Tells the students about a new material of a topic.</summary>
    public async Task MaterialAsync(int courseId, int materialId, string title)
    {
        const string sql = """
            SELECT e.student_id FROM course_materials m JOIN enrollments e ON e.course_id = m.course_id
            WHERE m.id = @materialId AND can_open_topic(e.student_id, m.topic_id)
            """;
        var request = new NotificationRequest(
            "MATERIAL", "New material", $"New material: {title}", $"/courses/{courseId}?material={materialId}",
            "MATERIAL", materialId
        );
        await notifications.NotifyManyAsync(await StudentsAsync(sql, new { materialId }), request);
    }

    /// <summary>Tells the students about new flashcards of a topic.</summary>
    public async Task FlashcardsAsync(int setId, string title)
    {
        const string sql = """
            SELECT e.student_id FROM flashcard_sets f JOIN enrollments e ON e.course_id = f.course_id
            WHERE f.id = @setId AND can_open_topic(e.student_id, f.topic_id)
            """;
        var request = new NotificationRequest(
            "MATERIAL", "New flashcards", $"New flashcards: {title}", $"/flashcards?set={setId}", "MATERIAL", setId
        );
        await notifications.NotifyManyAsync(await StudentsAsync(sql, new { setId }), request);
    }

    /// <summary>Tells the students about a new live class.</summary>
    public async Task LiveClassAsync(LiveClassDto live)
    {
        const string sql = """
            SELECT e.student_id FROM live_classes l JOIN enrollments e ON e.course_id = l.course_id
            WHERE l.id = @Id AND can_open_month(e.student_id, l.course_id, l.package_id, l.period)
            """;
        var request = new NotificationRequest(
            "COURSE", "New live class", $"{live.CourseTitle}: {live.Title}", $"/courses/{live.CourseId}",
            "LIVE_CLASS", live.Id
        );
        await notifications.NotifyManyAsync(await StudentsAsync(sql, new { live.Id }), request);
    }

    /// <summary>Reads the student ids with one query.</summary>
    private async Task<IEnumerable<int>> StudentsAsync(string sql, object values)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<int>(sql, values);
    }
}
