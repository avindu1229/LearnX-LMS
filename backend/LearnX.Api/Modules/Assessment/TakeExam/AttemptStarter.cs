using System.Text.Json;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Creates a new attempt with its own question order and end time.</summary>
public sealed class AttemptStarter(NpgsqlDataSource db)
{
    /// <summary>How many times this student already started the exam.</summary>
    public async Task<int> CountAttemptsAsync(int examId, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int>(
            "SELECT count(*)::int FROM exam_attempts WHERE exam_id = @examId AND student_id = @me",
            new { examId, me }
        );
    }

    /// <summary>
    /// Creates the attempt with its own question order, option order and end time.
    /// Returns null when another request created one at the same moment.
    /// </summary>
    public async Task<int?> CreateAttemptAsync(ExamRow exam, int me, int attemptNo)
    {
        await using var conn = await db.OpenConnectionAsync();
        var questions = (
            await conn.QueryAsync<int>(
                "SELECT question_id FROM exam_questions WHERE exam_id = @Id ORDER BY order_no",
                new { exam.Id }
            )
        ).AsList();
        var questionOrder = exam.ShuffleQuestions ? AssessmentRules.Shuffle(questions, Random.Shared) : questions;
        var optionOrder = await OptionOrderAsync(conn, questions, exam.ShuffleOptions);

        // The time ends after the duration, or when the exam closes, whichever comes first.
        var expires = new[] { DateTime.UtcNow.AddMinutes(exam.DurationMinutes), exam.EndsAt!.Value }.Min();
        try
        {
            await using var tx = await conn.BeginTransactionAsync();
            var attemptId = await conn.ExecuteScalarAsync<int>(
                """
                INSERT INTO exam_attempts (exam_id, student_id, attempt_no, expires_at, question_order,
                    option_order)
                VALUES (@Id, @me, @attemptNo, @expires, @questionJson::jsonb, @optionJson::jsonb) RETURNING id
                """,
                new
                {
                    exam.Id,
                    me,
                    attemptNo,
                    expires,
                    questionJson = JsonSerializer.Serialize(questionOrder),
                    optionJson = JsonSerializer.Serialize(optionOrder),
                },
                tx
            );
            await conn.ExecuteAsync(
                "INSERT INTO attempt_answers (attempt_id, question_id) SELECT @attemptId, unnest(@ids)",
                new { attemptId, ids = questions.ToArray() },
                tx
            );
            await conn.ExecuteAsync(
                "INSERT INTO attempt_events (attempt_id, event_type) VALUES (@attemptId, 'START')",
                new { attemptId },
                tx
            );
            await tx.CommitAsync();
            return attemptId;
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return null;
        }
    }

    /// <summary>For each question: its option ids in the order this student will see them.</summary>
    private static async Task<Dictionary<string, List<int>>> OptionOrderAsync(
        NpgsqlConnection conn, List<int> questionIds, bool shuffle
    )
    {
        var options = await conn.QueryAsync<(int QuestionId, int Id)>(
            """
            SELECT question_id, id FROM question_options WHERE question_id = ANY(@ids)
            ORDER BY question_id, order_no
            """,
            new { ids = questionIds.ToArray() }
        );
        return options
            .GroupBy(o => o.QuestionId)
            .ToDictionary(
                g => g.Key.ToString(),
                g =>
                    shuffle
                        ? AssessmentRules.Shuffle(g.Select(o => o.Id).ToList(), Random.Shared)
                        : g.Select(o => o.Id).ToList()
            );
    }
}
