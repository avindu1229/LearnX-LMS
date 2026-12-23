namespace LearnX.Api.Modules.Assessment;

/// <summary>Marks the simple questions of an attempt and adds up the score.</summary>
public static class ResultCalculator
{
    /// <summary>Marks MCQ, true/false and fill-in answers now. Written answers wait for the lecturer.</summary>
    public static async Task MarkAnswersAsync(NpgsqlConnection conn, NpgsqlTransaction tx, int attemptId, int examId)
    {
        var answers = await conn.QueryAsync<MarkingRow>(
            """
            SELECT aa.question_id, q.question_type, eq.marks AS max_marks, aa.selected_option_id,
                aa.answer_text, q.correct_answer, q.accepted_answers::text AS accepted_answers,
                (SELECT o.id FROM question_options o
                    WHERE o.question_id = q.id AND o.is_correct LIMIT 1) AS correct_option_id
            FROM attempt_answers aa
            JOIN questions q ON q.id = aa.question_id
            JOIN exam_questions eq ON eq.exam_id = @examId AND eq.question_id = q.id
            WHERE aa.attempt_id = @attemptId
            """,
            new { attemptId, examId },
            tx
        );
        foreach (var a in answers)
        {
            var marks = AutoMarking.AutoMark(
                a.QuestionType,
                a.MaxMarks,
                a.SelectedOptionId,
                a.CorrectOptionId,
                a.AnswerText,
                a.CorrectAnswer,
                AssessmentRules.ParseList(a.AcceptedAnswers)
            );
            // A written question left empty gets 0 at once, so the lecturer only marks real answers.
            if (marks is null && string.IsNullOrWhiteSpace(a.AnswerText))
                marks = 0;
            if (marks is null)
                continue;
            await conn.ExecuteAsync(
                """
                UPDATE attempt_answers SET auto_marks = @marks, marks_awarded = @marks
                WHERE attempt_id = @attemptId AND question_id = @QuestionId
                """,
                new { marks, attemptId, a.QuestionId },
                tx
            );
        }
    }

    /// <summary>Recalculates score, percentage and objective counts of the attempt's result from the answer rows.</summary>
    public static Task RecomputeAsync(NpgsqlConnection conn, NpgsqlTransaction tx, int attemptId) =>
        conn.ExecuteAsync(
            """
            UPDATE results r SET
                score = s.score,
                percentage = CASE WHEN r.total_marks > 0 THEN round(100 * s.score / r.total_marks,
                    2) ELSE 0 END,
                objective_correct = s.correct,
                objective_incorrect = s.incorrect,
                updated_at = now()
            FROM (SELECT COALESCE(sum(aa.marks_awarded), 0) AS score,
                         count(*) FILTER (WHERE q.question_type IN ('MCQ','TRUE_FALSE','FILL_BLANK')
                             AND aa.auto_marks > 0)::int AS correct,
                         count(*) FILTER (WHERE q.question_type IN ('MCQ','TRUE_FALSE','FILL_BLANK')
                             AND COALESCE(aa.auto_marks, 0) = 0)::int AS incorrect
                  FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id
                  WHERE aa.attempt_id = @attemptId) s
            WHERE r.attempt_id = @attemptId
            """,
            new { attemptId },
            tx
        );
}

/// <summary>One answer that must be marked.</summary>
public sealed class MarkingRow
{
    public int QuestionId { get; init; }
    public string QuestionType { get; init; } = "";
    public decimal MaxMarks { get; init; }
    public int? SelectedOptionId { get; init; }
    public string? AnswerText { get; init; }
    public string? CorrectAnswer { get; init; }
    public string? AcceptedAnswers { get; init; }
    public int? CorrectOptionId { get; init; }
}
