using System.Text.Json;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>
/// Change or delete a question. A question that was already used in an exam is copied, so old exams stay the same.
/// </summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class EditQuestionController(QuestionStore questionStore, CourseAccess access, NpgsqlDataSource db)
    : ControllerBase
{
    /// <summary>Edits keep the old version. A question already used in an exam with attempts, or in a scheduled exam, cannot change.</summary>
    [HttpPut("questions/{id:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Update(int id, QuestionInput input)
    {
        var me = User.GetUserId();
        var q = await questionStore.LoadAsync(id);
        if (q is null || !await access.IsCourseLecturerAsync(q.CourseId, me))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(input.TopicId) != q.CourseId)
            return this.Error(400, "Choose a topic of this course.");
        if (QuestionSaver.Validate(input) is { } error)
            return this.Error(400, error);
        await using var conn = await db.OpenConnectionAsync();
        if (await QuestionLocks.LockedAsync(conn, id))
            return this.Error(
                409,
                "This question is in a scheduled exam or already answered. Archive it and create a new one instead.",
                ErrorCodes.InUse
            );

        var before = QuestionStore.ToDto(q, await QuestionStore.OptionsAsync(conn, [id]));
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            """
            INSERT INTO question_versions (question_id, version, content, created_by)
            VALUES (@id, @Version, @content::jsonb, @me)
            """,
            new
            {
                id,
                q.Version,
                content = JsonSerializer.Serialize(before, WebJson.Options),
                me,
            },
            tx
        );
        await conn.ExecuteAsync(
            """
            UPDATE questions SET topic_id = @TopicId, question_type = @Type, difficulty = @Difficulty,
                marks = @Marks, language = @Language, question_text = @Text, explanation = @Explanation,
                correct_answer = @correct, accepted_answers = @accepted::jsonb, model_answer = @ModelAnswer,
                version = version + 1, updated_at = now(),
                status = CASE WHEN status = 'APPROVED' THEN 'DRAFT' ELSE status END
            WHERE id = @id
            """,
            QuestionSaver.Params(id, input),
            tx
        );
        await conn.ExecuteAsync("DELETE FROM question_options WHERE question_id = @id", new { id }, tx);
        await QuestionSaver.InsertOptionsAsync(conn, tx, id, input);
        await tx.CommitAsync();
        return Ok(await questionStore.DtoAsync(id));
    }

    /// <summary>Removes a question that no exam uses.</summary>
    [HttpDelete("questions/{id:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Delete(int id)
    {
        var q = await questionStore.LoadAsync(id);
        if (q is null || !await access.IsCourseLecturerAsync(q.CourseId, User.GetUserId()))
            return NotFound();
        if (q.Status is not ("DRAFT" or "REJECTED") || q.UsedInExams > 0)
            return this.Error(
                409,
                "Only unused draft or rejected questions can be deleted. Archive it instead.",
                ErrorCodes.InUse
            );
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM questions WHERE id = @id", new { id });
        return NoContent();
    }
}
