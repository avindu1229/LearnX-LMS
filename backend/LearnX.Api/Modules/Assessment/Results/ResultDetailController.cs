using System.Text.Json;

namespace LearnX.Api.Modules.Assessment;

/// <summary>One released result with correct answers and explanations.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Student)]
public sealed class ResultDetailController(NpgsqlDataSource db) : ControllerBase
{
    /// <summary>A released result with the correct answers and explanations. Unreleased results are 404 (not "yours yet").</summary>
    [HttpGet("me/results/{resultId:int}")]
    public async Task<IActionResult> MyResult(int resultId)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var head = await conn.QuerySingleOrDefaultAsync(
            """
            SELECT r.id, r.attempt_id, e.id AS exam_id, e.title AS exam_title, c.title AS course_title, r.score,
                r.total_marks, r.percentage, e.pass_percentage, r.objective_correct, r.objective_incorrect,
                r.released_at, r.overall_feedback, a.question_order::text AS question_order
            FROM results r JOIN exam_attempts a ON a.id = r.attempt_id JOIN exams e ON e.id = a.exam_id
            JOIN courses c ON c.id = e.course_id
            WHERE r.id = @resultId AND a.student_id = @me AND r.status = 'RELEASED'
            """,
            new { resultId, me }
        );
        if (head is null)
            return NotFound();
        int attemptId = head.attempt_id;
        var order = JsonSerializer.Deserialize<List<int>>((string)head.question_order) ?? [];
        var answers = await LoadResultAnswersAsync(conn, attemptId);
        var options = await AnswerOptions.LoadAsync(conn, answers.Keys.ToArray());
        var questions = order
            .Where(answers.ContainsKey)
            .Select((questionId, i) => ToResultQuestion(answers[questionId], i + 1, options))
            .ToList();

        return Ok(
            new
            {
                id = (int)head.id,
                examId = (int)head.exam_id,
                examTitle = (string)head.exam_title,
                courseTitle = (string)head.course_title,
                score = (decimal)head.score,
                totalMarks = (decimal)head.total_marks,
                percentage = (decimal)head.percentage,
                passed = head.pass_percentage is null
                    ? (bool?)null
                    : (decimal)head.percentage >= (decimal)head.pass_percentage,
                objectiveCorrect = (int)head.objective_correct,
                objectiveIncorrect = (int)head.objective_incorrect,
                status = "RELEASED",
                releasedAt = (DateTime)head.released_at,
                feedback = (string?)head.overall_feedback,
                questions,
            }
        );
    }

    /// <summary>One question on the result page: your answer, the correct answer and the marks.</summary>
    private static object ToResultQuestion(AnswerRow a, int orderNo, List<OptionRow> options) =>
        new
        {
            questionId = a.QuestionId,
            orderNo,
            text = a.QuestionText,
            type = a.QuestionType,
            topicName = a.TopicName,
            yourAnswer = AnswerText.Given(a, options),
            correctAnswer = AnswerText.Correct(a, options),
            explanation = a.Explanation,
            marksAwarded = a.MarksAwarded ?? 0,
            maxMarks = a.MaxMarks,
            isCorrect = AssessmentRules.IsObjective(a.QuestionType) ? (a.MarksAwarded ?? 0) >= a.MaxMarks : (bool?)null,
            feedback = a.Feedback,
        };

    /// <summary>Every answer of the attempt with its question, correct answer and marks, by question id.</summary>
    private static async Task<Dictionary<int, AnswerRow>> LoadResultAnswersAsync(NpgsqlConnection conn, int attemptId)
    {
        var rows = await conn.QueryAsync<AnswerRow>(
            """
            SELECT aa.question_id, q.question_type, q.question_text, t.name AS topic_name,
                eq.marks AS max_marks, aa.selected_option_id, aa.answer_text, aa.flagged, aa.auto_marks,
                aa.marks_awarded, aa.feedback, q.correct_answer, q.accepted_answers::text AS accepted_answers,
                q.explanation
            FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id
            JOIN course_topics t ON t.id = q.topic_id
            JOIN exam_attempts a ON a.id = aa.attempt_id JOIN exam_questions eq ON eq.exam_id = a.exam_id
              AND eq.question_id = q.id
            WHERE aa.attempt_id = @attemptId
            """,
            new { attemptId }
        );
        return rows.ToDictionary(a => a.QuestionId);
    }
}
