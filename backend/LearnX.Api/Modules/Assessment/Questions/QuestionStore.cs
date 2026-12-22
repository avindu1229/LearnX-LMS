using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Reads questions with their options.</summary>
public sealed class QuestionStore(NpgsqlDataSource db)
{
    /// <summary>The first part of every question query.</summary>
    public const string QuestionSelect = """
        SELECT q.id, q.course_id, q.topic_id, t.name AS topic_name, q.question_type, q.difficulty, q.marks,
            q.language, q.question_text, q.correct_answer, q.accepted_answers::text AS accepted_answers,
            q.model_answer, q.explanation, q.status, q.source, q.reject_reason, q.version,
            q.created_by AS created_by_id, u.full_name AS created_by_name, q.created_at, q.updated_at,
            (SELECT count(*)::int FROM exam_questions eq WHERE eq.question_id = q.id) AS used_in_exams
        FROM questions q JOIN course_topics t ON t.id = q.topic_id JOIN users u ON u.id = q.created_by
        """;

    /// <summary>One question, or null.</summary>
    public async Task<QuestionRow?> LoadAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<QuestionRow>(QuestionSelect + " WHERE q.id = @id", new { id });
    }

    /// <summary>One question with its options, ready for the browser.</summary>
    public async Task<object?> DtoAsync(int id)
    {
        var q = await LoadAsync(id);
        if (q is null)
            return null;
        await using var conn = await db.OpenConnectionAsync();
        return ToDto(q, await OptionsAsync(conn, [id]));
    }

    /// <summary>The answer options of many questions.</summary>
    public static async Task<ILookup<int, OptionRow>> OptionsAsync(NpgsqlConnection conn, int[] ids) =>
        (
            await conn.QueryAsync<OptionRow>(
                """
                SELECT id, question_id, option_text, is_correct, order_no FROM question_options
                WHERE question_id = ANY(@ids) ORDER BY order_no
                """,
                new { ids }
            )
        ).ToLookup(o => o.QuestionId);

    /// <summary>The lecturer's view of a question (includes answers; never sent to students).</summary>
    public static QuestionDto ToDto(QuestionRow q, ILookup<int, OptionRow> options) =>
        new(
            q.Id,
            q.CourseId,
            q.TopicId,
            q.TopicName,
            q.QuestionType,
            q.Difficulty,
            q.Marks,
            q.Language,
            q.QuestionText,
            q.Explanation,
            q.QuestionType == "MCQ"
                ? options[q.Id].Select(o => new QuestionOptionDto(o.Id, o.OptionText, o.IsCorrect, o.OrderNo)).ToList()
                : null,
            q.CorrectAnswer,
            q.QuestionType == "FILL_BLANK" ? AssessmentRules.ParseList(q.AcceptedAnswers) : null,
            q.ModelAnswer,
            q.Status,
            q.Source,
            q.Version,
            q.UsedInExams,
            new PersonRef(q.CreatedById, q.CreatedByName),
            q.CreatedAt,
            q.UpdatedAt,
            q.RejectReason
        );
}
