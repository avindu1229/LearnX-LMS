using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Approve or archive questions. Only approved questions can be used in exams.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class QuestionStatusController(QuestionStore questionStore, CourseAccess access, NpgsqlDataSource db)
    : ControllerBase
{
    /// <summary>Approves, rejects or archives one question.</summary>
    [HttpPost("questions/{id:int}/status")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> SetStatus(int id, QuestionStatusInput input)
    {
        var q = await questionStore.LoadAsync(id);
        if (q is null || !await access.IsCourseLecturerAsync(q.CourseId, User.GetUserId()))
            return NotFound();
        if (input.Status == "REJECTED" && string.IsNullOrWhiteSpace(input.Reason))
            return this.Error(400, "Give a reason for rejecting.");
        await using var conn = await db.OpenConnectionAsync();
        if (input.Status != "APPROVED" && await QuestionLocks.InScheduledExamAsync(conn, id))
            return this.Error(409, "This question is in a scheduled exam.", ErrorCodes.InUse);
        await conn.ExecuteAsync(
            "UPDATE questions SET status = @Status, reject_reason = @reason, updated_at = now() WHERE id = @id",
            new
            {
                id,
                input.Status,
                reason = input.Status == "REJECTED" ? input.Reason!.Trim() : null,
            }
        );
        return Ok(await questionStore.DtoAsync(id));
    }

    /// <summary>The same for many questions.</summary>
    [HttpPost("courses/{courseId:int}/questions/bulk-status")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> BulkStatus(int courseId, BulkStatusInput input)
    {
        if (!await access.IsCourseLecturerAsync(courseId, User.GetUserId()))
            return NotFound();
        if (input.Status == "REJECTED" && string.IsNullOrWhiteSpace(input.Reason))
            return this.Error(400, "Give a reason for rejecting.");
        await using var conn = await db.OpenConnectionAsync();
        var n = await conn.ExecuteAsync(
            """
            UPDATE questions SET status = @Status,
                reject_reason = CASE WHEN @Status = 'REJECTED' THEN @Reason END, updated_at = now()
            WHERE course_id = @courseId AND id = ANY(@QuestionIds)
              AND (@Status = 'APPROVED' OR NOT EXISTS (SELECT 1 FROM exam_questions eq
                  JOIN exams e ON e.id = eq.exam_id
                                                       WHERE eq.question_id = questions.id
                                                         AND e.status = 'SCHEDULED'))
            """,
            new { courseId, input.QuestionIds, input.Status, input.Reason }
        );
        return Ok(new { updated = n });
    }
}
