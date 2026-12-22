namespace LearnX.Api.Modules.Assessment;

/// <summary>Integrity report of an exam, and the timeline of one attempt.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class IntegrityController(LecturerExamAccess lecturerExamAccess, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>The warning signs of all attempts of an exam.</summary>
    [HttpGet("exams/{examId:int}/integrity")]
    public async Task<IActionResult> Integrity(int examId)
    {
        if (await lecturerExamAccess.OwnExamAsync(examId, User) is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var names = (
            await conn.QueryAsync<(int AttemptId, int StudentId, string FullName, string? Number)>(
                """
                SELECT a.id, u.id, u.full_name, sp.student_number FROM exam_attempts a
                JOIN users u ON u.id = a.student_id
                LEFT JOIN student_profiles sp ON sp.user_id = u.id WHERE a.exam_id = @examId ORDER BY a.id
                """,
                new { examId }
            )
        ).ToList();
        var stats = await IntegrityReader.IntegrityAsync(conn, examId);
        return Ok(
            names.Select(n =>
            {
                var s = stats.GetValueOrDefault(n.AttemptId);
                return new
                {
                    n.AttemptId,
                    student = new { id = n.StudentId, fullName = n.FullName, studentNumber = n.Number },
                    focusLosses = s?.FocusLosses ?? 0,
                    answerChanges = s?.AnswerChanges ?? 0,
                    fastAnswers = s?.FastAnswers ?? 0,
                    longPauses = s?.LongPauses ?? 0,
                    level = s?.Level ?? "NORMAL",
                    reasons = s?.Reasons ?? [],
                };
            })
        );
    }

    /// <summary>What happened in one attempt, step by step.</summary>
    [HttpGet("attempts/{attemptId:int}/events")]
    public async Task<IActionResult> Timeline(int attemptId)
    {
        var (attempt, _) = await lecturerExamAccess.OwnAttemptAsync(attemptId, User);
        if (attempt is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<(string Type, int? QuestionId, DateTime At)>(
            """
            SELECT event_type, question_id, server_at FROM attempt_events WHERE attempt_id = @attemptId
            ORDER BY server_at, id
            """,
            new { attemptId }
        );
        return Ok(rows.Select(r => new { type = r.Type, questionId = r.QuestionId, at = r.At }));
    }
}
