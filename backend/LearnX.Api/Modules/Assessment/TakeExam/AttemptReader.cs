namespace LearnX.Api.Modules.Assessment;

/// <summary>Builds the exam page for the student, with the saved answers.</summary>
public sealed class AttemptReader(NpgsqlDataSource db)
{
    /// <summary>Puts the questions in this student's own order and adds the saved answers.</summary>
    public async Task<AttemptDto> AttemptDtoAsync(AttemptRow attempt, string examTitle)
    {
        await using var conn = await db.OpenConnectionAsync();
        var answers = (
            await conn.QueryAsync<AnswerRow>(
                """
                SELECT aa.question_id, q.question_type, q.question_text, eq.marks AS max_marks,
                    aa.selected_option_id, aa.answer_text, aa.flagged
                FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id
                JOIN exam_questions eq ON eq.exam_id = @ExamId AND eq.question_id = q.id
                WHERE aa.attempt_id = @Id
                """,
                new { attempt.ExamId, attempt.Id }
            )
        ).ToDictionary(a => a.QuestionId);
        var optionText = (
            await conn.QueryAsync<(int Id, string Text)>(
                "SELECT id, option_text FROM question_options WHERE question_id = ANY(@ids)",
                new { ids = answers.Keys.ToArray() }
            )
        ).ToDictionary(o => o.Id, o => o.Text);
        var optionOrder = AssessmentStore.OptionOrder(attempt);

        var questions = AssessmentStore
            .QuestionOrder(attempt)
            .Where(answers.ContainsKey)
            .Select((questionId, i) => ToAttemptQuestion(answers[questionId], i + 1, optionOrder, optionText))
            .ToList();
        return new AttemptDto(
            attempt.Id,
            attempt.ExamId,
            examTitle,
            attempt.Status,
            attempt.StartedAt,
            attempt.ExpiresAt,
            DateTime.UtcNow,
            attempt.SubmittedAt,
            questions,
            []
        );
    }

    /// <summary>One question on the exam page. Options have only an id and text: never which one is correct.</summary>
    private static AttemptQuestionDto ToAttemptQuestion(
        AnswerRow a, int orderNo, Dictionary<int, List<int>> optionOrder,
        Dictionary<int, string> optionText
    )
    {
        var options =
            a.QuestionType == "MCQ"
                ? optionOrder
                    .GetValueOrDefault(a.QuestionId, [])
                    .Select(id => new AttemptOptionDto(id, optionText[id]))
                    .ToList()
                : null;
        var answered = a.SelectedOptionId is not null || a.AnswerText is not null;
        var answer = answered ? new AttemptAnswerDto(a.SelectedOptionId, a.AnswerText) : null;
        return new AttemptQuestionDto(
            a.QuestionId, orderNo, a.QuestionType, a.QuestionText, a.MaxMarks, options, answer,
            a.Flagged
        );
    }
}
