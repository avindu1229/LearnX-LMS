using System.Text.Json;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Checks and saves questions with their options.</summary>
public sealed class QuestionSaver(NpgsqlDataSource db)
{
    public static string? Validate(QuestionInput i) =>
        QuestionRules.ValidateQuestion(
            i.Type,
            i.Options?.Select(o => (o.Text, o.IsCorrect)).ToList(),
            i.CorrectAnswer,
            i.AcceptedAnswers
        );

    public static object Params(int id, QuestionInput i) =>
        new
        {
            id,
            i.TopicId,
            i.Type,
            i.Difficulty,
            i.Marks,
            i.Language,
            Text = i.Text.Trim(),
            Explanation = TextInput.Clean(i.Explanation),
            ModelAnswer = TextInput.Clean(i.ModelAnswer),
            correct = i.Type == "TRUE_FALSE" ? i.CorrectAnswer : null,
            accepted = i.Type == "FILL_BLANK"
                ? JsonSerializer.Serialize(
                    i.AcceptedAnswers!.Where(a => !string.IsNullOrWhiteSpace(a)).Select(a => a.Trim())
                )
                : null,
        };

    public async Task<int> InsertAsync(int courseId, QuestionInput input, int me, string source)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var id = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO questions (course_id, topic_id, question_type, difficulty, marks, language, question_text, correct_answer, accepted_answers,
                                   model_answer, explanation, status, source, created_by)
            VALUES (@courseId, @TopicId, @Type, @Difficulty, @Marks, @Language, @Text, @correct, @accepted::jsonb, @ModelAnswer, @Explanation, 'DRAFT', @source, @me)
            RETURNING id
            """,
            new
            {
                courseId,
                input.TopicId,
                input.Type,
                input.Difficulty,
                input.Marks,
                input.Language,
                Text = input.Text.Trim(),
                source,
                me,
                Explanation = TextInput.Clean(input.Explanation),
                ModelAnswer = TextInput.Clean(input.ModelAnswer),
                correct = input.Type == "TRUE_FALSE" ? input.CorrectAnswer : null,
                accepted = input.Type == "FILL_BLANK"
                    ? JsonSerializer.Serialize(
                        input.AcceptedAnswers!.Where(a => !string.IsNullOrWhiteSpace(a)).Select(a => a.Trim())
                    )
                    : null,
            },
            tx
        );
        await InsertOptionsAsync(conn, tx, id, input);
        await tx.CommitAsync();
        return id;
    }

    public static async Task InsertOptionsAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int id, QuestionInput input
    )
    {
        if (input.Type != "MCQ" || input.Options is null)
            return;
        var n = 0;
        foreach (var o in input.Options)
            await conn.ExecuteAsync(
                "INSERT INTO question_options (question_id, option_text, is_correct, order_no) VALUES (@id, @t, @c, @n)",
                new
                {
                    id,
                    t = o.Text.Trim(),
                    c = o.IsCorrect,
                    n = ++n,
                },
                tx
            );
    }
}
