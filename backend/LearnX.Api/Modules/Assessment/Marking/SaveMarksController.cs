namespace LearnX.Api.Modules.Assessment;

/// <summary>Saves the marks and feedback of the lecturer.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class SaveMarksController(LecturerExamAccess lecturerExamAccess, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>Saves the lecturer's marks. Not allowed once RELEASED. A VERIFIED result goes back to DRAFT when marks change.</summary>
    [HttpPut("attempts/{attemptId:int}/marks")]
    public async Task<IActionResult> SaveMarks(int attemptId, MarksInput input)
    {
        var (attempt, _) = await lecturerExamAccess.OwnAttemptAsync(attemptId, User);
        if (attempt is null)
            return NotFound();
        if (attempt.Status == "IN_PROGRESS")
            return this.Error(409, "The student is still writing this exam.", ErrorCodes.InvalidState);
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var status = await conn.ExecuteScalarAsync<string>(
            "SELECT status FROM results WHERE attempt_id = @attemptId",
            new { attemptId }
        );
        if (status == "RELEASED")
            return this.Error(409, "This result is already released.", ErrorCodes.InvalidState);
        if (await CheckMarksAsync(conn, attempt.ExamId, input.Marks) is { } problem)
            return this.Error(400, problem);
        await StoreMarksAsync(conn, attemptId, input, me);
        var r = await conn.QuerySingleAsync(
            "SELECT id, score, total_marks, status FROM results WHERE attempt_id = @attemptId",
            new { attemptId }
        );
        return Ok(
            new
            {
                resultId = (int)r.id, score = (decimal)r.score, totalMarks = (decimal)r.total_marks,
                status = (string)r.status,
            }
        );
    }

    /// <summary>Every mark must belong to a question of this exam and not be above its maximum. Returns the problem or null.</summary>
    private static async Task<string?> CheckMarksAsync(NpgsqlConnection conn, int examId, MarkInput[] marks)
    {
        var rows = await conn.QueryAsync<(int QuestionId, decimal Marks)>(
            "SELECT question_id, marks FROM exam_questions WHERE exam_id = @examId",
            new { examId }
        );
        var max = rows.ToDictionary(x => x.QuestionId, x => x.Marks);
        foreach (var m in marks)
        {
            if (!max.TryGetValue(m.QuestionId, out var limit))
                return "That question is not in this exam.";
            if (m.MarksAwarded > limit)
                return $"Marks for a question cannot be more than {limit}.";
        }
        return null;
    }

    /// <summary>Saves the marks and the feedback, then adds up the score again, all in one transaction.</summary>
    private static async Task StoreMarksAsync(NpgsqlConnection conn, int attemptId, MarksInput input, int me)
    {
        await using var tx = await conn.BeginTransactionAsync();
        foreach (var m in input.Marks)
            await conn.ExecuteAsync(
                """
                UPDATE attempt_answers
                SET marks_awarded = @MarksAwarded, feedback = @feedback, marked_by = @me, marked_at = now()
                WHERE attempt_id = @attemptId AND question_id = @QuestionId
                """,
                new
                {
                    m.MarksAwarded,
                    feedback = TextInput.Clean(m.Feedback),
                    me,
                    attemptId,
                    m.QuestionId,
                },
                tx
            );
        await conn.ExecuteAsync(
            """
            UPDATE results SET overall_feedback = COALESCE(@feedback, overall_feedback), status = 'DRAFT',
                   verified_by = NULL, verified_at = NULL
            WHERE attempt_id = @attemptId
            """,
            new { feedback = TextInput.Clean(input.OverallFeedback), attemptId },
            tx
        );
        await ResultCalculator.RecomputeAsync(conn, tx, attemptId);
        await tx.CommitAsync();
    }
}
