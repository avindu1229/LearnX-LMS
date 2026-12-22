using System.Text.Json;
using LearnX.Api.Common.Engagement;

namespace LearnX.Api.Modules.Courses;

/// <summary>Marks the student's answers. This works once for each set.</summary>
[ApiController]
[Route("api/ai/practice")]
[Authorize(Roles = Roles.Student)]
public sealed class PracticeCheckController(NpgsqlDataSource db, IEngagementService engagement) : ControllerBase
{
    /// <summary>Marks the answers once. MCQ/TF exact, FILL_BLANK flexible match, SHORT_ANSWER self-rated with the model answer.</summary>
    [HttpPost("{setId:int}/check")]
    public async Task<IActionResult> Check(int setId, PracticeCheckInput input)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var set = await conn.QuerySingleOrDefaultAsync<PracticeSetRow>(
            PracticeStore.SetSelect + " WHERE s.id = @setId AND s.student_id = @me",
            new { setId, me }
        );
        if (set is null)
            return NotFound();
        if (set.CheckedAt is not null)
            return this.Error(409, "This practice set was already checked.", ErrorCodes.InvalidState);
        var questions = (
            await conn.QueryAsync<PracticeQuestionRow>(
                "SELECT * FROM practice_questions WHERE set_id = @setId ORDER BY order_no",
                new { setId }
            )
        ).AsList();

        var answers = input.Answers.GroupBy(a => a.QuestionId).ToDictionary(g => g.Key, g => g.First());
        var results = new List<object>();
        var correct = 0;
        await using var tx = await conn.BeginTransactionAsync();
        foreach (var q in questions)
        {
            var isCorrect = await MarkQuestionAsync(conn, tx, q, answers.GetValueOrDefault(q.Id));
            if (isCorrect == true)
                correct++;
            results.Add(
                new { questionId = q.Id, isCorrect, correctAnswer = q.CorrectAnswer, explanation = q.Explanation }
            );
        }
        await conn.ExecuteAsync(
            "UPDATE practice_sets SET score = @correct, checked_at = now() WHERE id = @setId",
            new { correct, setId },
            tx
        );
        await tx.CommitAsync();
        await engagement.RecordActivityAsync(
            me, LearningActivity.PracticeCompleted, "PRACTICE_SET", setId, set.CourseId
        );
        return Ok(new { score = correct, total = questions.Count, results });
    }

    /// <summary>Marks one answer with fixed rules (no AI), saves it, and says if it was right.</summary>
    private static async Task<bool?> MarkQuestionAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, PracticeQuestionRow q, PracticeAnswer? answer
    )
    {
        var accepted = q.AcceptedAnswers is null ? null : JsonSerializer.Deserialize<List<string>>(q.AcceptedAnswers);
        var optionId = answer?.OptionId?.ToString();
        var isCorrect = PracticeRules.Mark(q.QuestionType, q.CorrectAnswer ?? "", accepted, optionId, answer?.Text);
        var studentAnswer = optionId ?? answer?.Text;
        if (studentAnswer is { Length: > 1000 })
            studentAnswer = studentAnswer[..1000];
        await conn.ExecuteAsync(
            """
            UPDATE practice_questions SET student_answer = @studentAnswer, is_correct = @isCorrect
            WHERE id = @Id
            """,
            new { studentAnswer, isCorrect, q.Id },
            tx
        );
        return isCorrect;
    }
}
