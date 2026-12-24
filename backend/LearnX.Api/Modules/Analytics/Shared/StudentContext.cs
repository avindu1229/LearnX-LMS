using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>More about one student: coming exams, study language and helpful materials.</summary>
public sealed class StudentContext(NpgsqlDataSource db, ILearningResources resources)
{
    /// <summary>The student's next exams.</summary>
    public async Task<List<UpcomingExam>> UpcomingExamsAsync(int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<UpcomingExam>(
                """
                SELECT u.exam_id, u.course_id, u.title, u.starts_at, u.topic_ids FROM v_upcoming_exams u
                WHERE EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = @studentId
                    AND e.course_id = u.course_id AND e.status = 'ACTIVE')
                ORDER BY u.starts_at
                """,
                new { studentId }
            )
        ).AsList();
    }

    /// <summary>Up to 4 things to study for this topic.</summary>
    public Task<IReadOnlyList<LearningResource>> ResourcesAsync(int topicId, string language) =>
        resources.ForTopicAsync(topicId, language, 4);

    /// <summary>The language the student likes to learn in.</summary>
    public async Task<string> LanguageAsync(int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<string?>(
            "SELECT preferred_language FROM student_profiles WHERE user_id = @studentId",
            new { studentId }
        ) ?? "EN";
    }
}

/// <summary>An exam that did not close yet.</summary>
public sealed class UpcomingExam
{
    public int ExamId { get; init; }
    public int CourseId { get; init; }
    public string Title { get; init; } = "";
    public DateTime StartsAt { get; init; }
    public int[] TopicIds { get; init; } = [];
}
