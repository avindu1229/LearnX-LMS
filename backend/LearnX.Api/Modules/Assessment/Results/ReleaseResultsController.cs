using LearnX.Api.Common.Events;
using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Results go DRAFT → VERIFIED → RELEASED. Students see them only at the last step.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class ReleaseResultsController(
    LecturerExamAccess lecturerExamAccess, NpgsqlDataSource db, INotificationService notifications,
    ResultsReleasedPublisher events
) : ControllerBase
{
    /// <summary>DRAFT → VERIFIED for results with nothing left to mark (all of them by default).</summary>
    [HttpPost("exams/{examId:int}/results/verify")]
    public async Task<IActionResult> Verify(int examId, ResultIdsInput input)
    {
        if (await lecturerExamAccess.OwnExamAsync(examId, User) is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var ids = input.ResultIds is { Length: > 0 } ? input.ResultIds : null;
        var candidates = await conn.ExecuteScalarAsync<int>(
            """
            SELECT count(*)::int FROM results r JOIN exam_attempts a ON a.id = r.attempt_id
            WHERE a.exam_id = @examId AND r.status = 'DRAFT' AND (@ids::int[] IS NULL OR r.id = ANY(@ids))
            """,
            new { examId, ids }
        );
        var verified = await conn.ExecuteAsync(
            """
            UPDATE results r SET status = 'VERIFIED', verified_by = @me, verified_at = now(), updated_at = now()
            FROM exam_attempts a
            WHERE a.id = r.attempt_id AND a.exam_id = @examId AND r.status = 'DRAFT'
              AND (@ids::int[] IS NULL OR r.id = ANY(@ids))
              AND NOT EXISTS (SELECT 1 FROM attempt_answers aa WHERE aa.attempt_id = a.id
                  AND aa.marks_awarded IS NULL)
            """,
            new { examId, ids, me = User.GetUserId() }
        );
        return Ok(new { verified, skipped = candidates - verified });
    }

    /// <summary>VERIFIED → RELEASED. Students are told, and Module 4/5 recalculate (results-released event).</summary>
    [HttpPost("exams/{examId:int}/results/release")]
    public async Task<IActionResult> Release(int examId, ResultIdsInput input)
    {
        var exam = await lecturerExamAccess.OwnExamAsync(examId, User);
        if (exam is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var ids = input.ResultIds is { Length: > 0 } ? input.ResultIds : null;
        var released = (
            await conn.QueryAsync<(int ResultId, int StudentId)>(
                """
                UPDATE results r SET status = 'RELEASED', released_by = @me, released_at = now(),
                    updated_at = now()
                FROM exam_attempts a
                WHERE a.id = r.attempt_id AND a.exam_id = @examId AND r.status = 'VERIFIED'
                  AND (@ids::int[] IS NULL OR r.id = ANY(@ids))
                RETURNING r.id, a.student_id
                """,
                new { examId, ids, me = User.GetUserId() }
            )
        ).ToList();
        foreach (var (resultId, studentId) in released)
            await notifications.NotifyAsync(
                studentId,
                new NotificationRequest(
                    "RESULT",
                    "Result released",
                    $"Your result for {exam.Title} is ready.",
                    $"/student/results/{resultId}",
                    "RESULT",
                    resultId,
                    Email: true
                )
            );
        if (released.Count > 0)
            await events.PublishAsync(
                new ResultsReleased(
                    examId,
                    exam.CourseId,
                    released.Select(r => r.StudentId).Distinct().ToList(),
                    released.Select(r => r.ResultId).ToList()
                )
            );
        return Ok(new { released = released.Count });
    }
}
