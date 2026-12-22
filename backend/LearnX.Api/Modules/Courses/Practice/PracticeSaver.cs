using System.Text.Json;

namespace LearnX.Api.Modules.Courses;

/// <summary>Saves a new practice set with its questions.</summary>
public sealed class PracticeSaver(NpgsqlDataSource db)
{
    /// <summary>Saves the set and its questions in one transaction. Returns the new set id.</summary>
    public async Task<int> SaveSetAsync(PracticeInput input, List<ValidQuestion> questions, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var setId = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO practice_sets (student_id, course_id, topic_id, question_type, difficulty, language,
                total)
            VALUES (@me, @CourseId, @TopicId, @QuestionType, @Difficulty, @Language, @total) RETURNING id
            """,
            new
            {
                me, input.CourseId, input.TopicId, input.QuestionType, input.Difficulty, input.Language,
                total = questions.Count,
            },
            tx
        );
        var orderNo = 0;
        foreach (var q in questions)
            await SaveQuestionAsync(conn, tx, setId, ++orderNo, q);
        await tx.CommitAsync();
        return setId;
    }

    /// <summary>Saves one question. Options and accepted answers are stored as JSON.</summary>
    private static Task SaveQuestionAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int setId, int orderNo, ValidQuestion q
    )
    {
        var options = q.Options?.Select(o => new { id = o.Id, text = o.Text });
        return conn.ExecuteAsync(
            """
            INSERT INTO practice_questions
                   (set_id, order_no, question_type, question_text, options, correct_answer, accepted_answers,
                       explanation)
            VALUES (@setId, @orderNo, @Type, @Text, @options::jsonb, @CorrectAnswer, @accepted::jsonb,
                @Explanation)
            """,
            new
            {
                setId,
                orderNo,
                q.Type,
                q.Text,
                q.CorrectAnswer,
                q.Explanation,
                options = options is null ? null : JsonSerializer.Serialize(options, WebJson.Options),
                accepted = q.Accepted is null ? null : JsonSerializer.Serialize(q.Accepted, WebJson.Options),
            },
            tx
        );
    }
}
