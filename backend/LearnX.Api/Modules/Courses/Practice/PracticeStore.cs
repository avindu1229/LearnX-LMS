using System.Text.Json;

namespace LearnX.Api.Modules.Courses;

/// <summary>Reads practice sets. Correct answers are hidden until the set was checked.</summary>
public sealed class PracticeStore(NpgsqlDataSource db)
{
    /// <summary>The first part of every practice set query.</summary>
    public const string SetSelect = """
        SELECT s.id, s.student_id, s.course_id, s.topic_id, t.name AS topic_name, s.question_type, s.difficulty,
            s.language, s.total, s.score, s.checked_at, s.created_at
        FROM practice_sets s JOIN course_topics t ON t.id = s.topic_id
        """;

    /// <summary>One practice set of this student, or null.</summary>
    public async Task<object?> LoadAsync(int setId, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        var set = await conn.QuerySingleOrDefaultAsync<PracticeSetRow>(
            SetSelect + " WHERE s.id = @setId AND s.student_id = @me",
            new { setId, me }
        );
        if (set is null)
            return null;
        var questions = await conn.QueryAsync<PracticeQuestionRow>(
            "SELECT * FROM practice_questions WHERE set_id = @setId ORDER BY order_no",
            new { setId }
        );
        return ToDto(set, questions.ToList());
    }

    /// <summary>Correct answers and explanations are only included after the set was checked.</summary>
    public static object ToDto(PracticeSetRow s, List<PracticeQuestionRow> questions) =>
        new
        {
            s.Id,
            s.CourseId,
            s.TopicId,
            s.TopicName,
            s.QuestionType,
            s.Difficulty,
            s.Language,
            s.Total,
            s.CreatedAt,
            @checked = s.CheckedAt is not null,
            score = s.Score,
            questions = questions.Select(q => new
            {
                id = q.Id,
                type = q.QuestionType,
                text = q.QuestionText,
                options = q.Options is null ? (JsonElement?)null : JsonSerializer.Deserialize<JsonElement>(q.Options),
                studentAnswer = s.CheckedAt is null ? null : q.StudentAnswer,
                isCorrect = s.CheckedAt is null ? null : q.IsCorrect,
                correctAnswer = s.CheckedAt is null ? null : q.CorrectAnswer,
                explanation = s.CheckedAt is null ? null : q.Explanation,
            }),
        };
}
