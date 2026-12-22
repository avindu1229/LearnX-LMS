namespace LearnX.Api.Modules.Analytics;

/// <summary>The score of every student in every topic of a course (from released exams).</summary>
public static class ClassScores
{
    /// <summary>The marks of every student in every topic of the course.</summary>
    public static async Task<List<ClassScore>> ScoresAsync(NpgsqlConnection conn, int courseId) =>
        (
            await conn.QueryAsync<ClassScore>(
                """
                SELECT o.student_id, o.topic_id, sum(o.marks_awarded) AS scored, sum(o.max_marks) AS max
                FROM v_question_outcomes o
                JOIN enrollments e ON e.student_id = o.student_id AND e.course_id = o.course_id
                  AND e.status = 'ACTIVE'
                WHERE o.course_id = @courseId GROUP BY o.student_id, o.topic_id
                """,
                new { courseId }
            )
        ).AsList();
}

/// <summary>Every (active student, topic) pair of the course: marks-weighted percentage from released exams.</summary>
public sealed class ClassScore
{
    public int StudentId { get; init; }
    public int TopicId { get; init; }
    public decimal Scored { get; init; }
    public decimal Max { get; init; }
    public decimal Pct => Max <= 0 ? 0 : Math.Round(100m * Scored / Max, 1);
}
