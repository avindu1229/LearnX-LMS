using LearnX.Api.Common.Notifications;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Cancel a scheduled exam and tell the students why.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class CancelExamController(
    AssessmentStore assessmentStore, CourseAccess access, NpgsqlDataSource db,
    INotificationService notifications
) : ControllerBase
{
    /// <summary>Cancels the exam and tells the students.</summary>
    [HttpPost("exams/{id:int}/cancel")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Cancel(int id, CancelInput input)
    {
        var exam = await assessmentStore.ExamAsync(id);
        if (exam is null || !await access.IsCourseLecturerAsync(exam.CourseId, User.GetUserId()))
            return NotFound();
        if (exam.Status != "SCHEDULED")
            return this.Error(409, "Only a scheduled exam can be cancelled.", ErrorCodes.InvalidState);
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE exams SET status = 'CANCELLED', cancel_reason = @reason, updated_at = now() WHERE id = @id",
            new { id, reason = input.Reason.Trim() }
        );
        await notifications.NotifyCourseStudentsAsync(
            exam.CourseId,
            new NotificationRequest(
                "EXAM",
                "Exam cancelled",
                $"{exam.Title} ({exam.CourseTitle}) was cancelled: {input.Reason.Trim()}",
                "/student/exams",
                "EXAM",
                id,
                Email: true
            )
        );
        return Ok(await assessmentStore.ExamAsync(id));
    }
}
