namespace LearnX.Api.Modules.Assessment;

/// <summary>The marking page: one student's answers next to the correct answers.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class MarkingController(LecturerExamAccess lecturerExamAccess, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>One attempt with all answers, ready to mark.</summary>
    [HttpGet("attempts/{attemptId:int}/marking")]
    public async Task<IActionResult> Marking(int attemptId)
    {
        var (attempt, exam) = await lecturerExamAccess.OwnAttemptAsync(attemptId, User);
        if (attempt is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var student = await conn.QuerySingleAsync(
            """
            SELECT u.id, u.full_name, sp.student_number FROM users u
            LEFT JOIN student_profiles sp ON sp.user_id = u.id WHERE u.id = @StudentId
            """,
            new { attempt.StudentId }
        );
        var answers = await LoadAnswersToMarkAsync(conn, attempt);
        var options = await AnswerOptions.LoadAsync(conn, answers.Keys.ToArray());
        var result = await conn.QuerySingleOrDefaultAsync<ResultRow>(
            """
            SELECT id, attempt_id, score, total_marks, percentage, objective_correct, objective_incorrect,
                status, overall_feedback, released_at
            FROM results WHERE attempt_id = @attemptId
            """,
            new { attemptId }
        );
        var list = AssessmentStore
            .QuestionOrder(attempt)
            .Where(answers.ContainsKey)
            .Select((questionId, i) => ToMarkingQuestion(answers[questionId], i + 1, options))
            .ToList();
        return Ok(
            new
            {
                attempt = new
                {
                    attempt.Id, attempt.ExamId, examTitle = exam!.Title, attempt.Status,
                    attempt.StartedAt, attempt.SubmittedAt,
                },
                student = new
                {
                    id = (int)student.id, fullName = (string)student.full_name,
                    studentNumber = (string?)student.student_number,
                },
                result,
                answers = list,
                uploads = Array.Empty<object>(),
                overallFeedback = result?.OverallFeedback,
            }
        );
    }

    /// <summary>All answers of one attempt with the marking guide (model answer) for the lecturer, by question id.</summary>
    private static async Task<Dictionary<int, AnswerRow>> LoadAnswersToMarkAsync(
        NpgsqlConnection conn, AttemptRow attempt
    )
    {
        var rows = await conn.QueryAsync<AnswerRow>(
            """
            SELECT aa.question_id, q.question_type, q.question_text, t.name AS topic_name,
                eq.marks AS max_marks, aa.selected_option_id, aa.answer_text, aa.flagged, aa.auto_marks,
                aa.marks_awarded, aa.feedback, q.correct_answer, q.accepted_answers::text AS accepted_answers,
                q.model_answer, q.explanation
            FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id
            JOIN course_topics t ON t.id = q.topic_id
            JOIN exam_questions eq ON eq.exam_id = @ExamId AND eq.question_id = q.id
            WHERE aa.attempt_id = @Id
            """,
            new { attempt.ExamId, attempt.Id }
        );
        return rows.ToDictionary(a => a.QuestionId);
    }

    /// <summary>One question on the marking page: the student's answer next to the correct or model answer.</summary>
    private static object ToMarkingQuestion(AnswerRow a, int orderNo, List<OptionRow> options) =>
        new
        {
            questionId = a.QuestionId,
            orderNo,
            type = a.QuestionType,
            text = a.QuestionText,
            topicName = a.TopicName,
            maxMarks = a.MaxMarks,
            modelAnswer = a.ModelAnswer,
            correctAnswer = AnswerText.Correct(a, options),
            studentAnswer = AnswerText.Given(a, options),
            autoMarks = a.AutoMarks,
            marksAwarded = a.MarksAwarded,
            feedback = a.Feedback,
            needsMarking = a.MarksAwarded is null,
        };
}
