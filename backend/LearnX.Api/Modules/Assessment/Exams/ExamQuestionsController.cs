namespace LearnX.Api.Modules.Assessment;

/// <summary>Choose which questions are in the exam.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class ExamQuestionsController(ExamAccess examAccess, AssessmentStore assessmentStore, NpgsqlDataSource db)
    : ControllerBase
{
    /// <summary>Replaces the exam's question list (in the given order). Only APPROVED questions of the same course.</summary>
    [HttpPut("exams/{id:int}/questions")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> SetQuestions(int id, ExamQuestionsInput input)
    {
        if (await examAccess.OwnDraftAsync(this, id) is { } problem)
            return problem;
        var exam = (await assessmentStore.ExamAsync(id))!;
        var ids = input.Questions.Select(q => q.QuestionId).ToArray();
        if (ids.Distinct().Count() != ids.Length)
            return this.Error(400, "A question can only be in the exam once.");
        await using var conn = await db.OpenConnectionAsync();
        var marks = (
            await conn.QueryAsync<(int Id, decimal Marks)>(
                """
                SELECT id, marks FROM questions WHERE id = ANY(@ids) AND course_id = @CourseId
                  AND status = 'APPROVED'
                """,
                new { ids, exam.CourseId }
            )
        ).ToDictionary(r => r.Id, r => r.Marks);
        if (marks.Count != ids.Length)
            return this.Error(400, "Only approved questions of this course can be added.");

        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync("DELETE FROM exam_questions WHERE exam_id = @id", new { id }, tx);
        var n = 0;
        foreach (var q in input.Questions)
            await conn.ExecuteAsync(
                """
                INSERT INTO exam_questions (exam_id, question_id, order_no, marks)
                VALUES (@id, @QuestionId, @n, @m)
                """,
                new
                {
                    id,
                    q.QuestionId,
                    n = ++n,
                    m = q.Marks ?? marks[q.QuestionId],
                },
                tx
            );
        await conn.ExecuteAsync("UPDATE exams SET updated_at = now() WHERE id = @id", new { id }, tx);
        await tx.CommitAsync();
        return Ok(await assessmentStore.ExamAsync(id));
    }
}
