using LearnX.Api.Common.Notifications;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Give an exam a start and end time.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class ScheduleExamController(
    ExamAccess examAccess, AssessmentStore assessmentStore, NpgsqlDataSource db,
    INotificationService notifications, CourseAccess access
) : ControllerBase
{
    /// <summary>Opens the exam for the chosen time and tells the students.</summary>
    [HttpPost("exams/{id:int}/schedule")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Schedule(int id, ScheduleInput input)
    {
        if (await examAccess.OwnDraftAsync(this, id) is { } problem)
            return problem;
        var exam = (await assessmentStore.ExamAsync(id))!;
        var starts = input.StartsAt.ToUniversalTime();
        var ends = input.EndsAt.ToUniversalTime();
        if (exam.QuestionCount == 0)
            return this.Error(400, "Add at least one question before scheduling.");
        if (starts <= DateTime.UtcNow)
            return this.Error(400, "The start time must be in the future.");
        if (ends <= starts)
            return this.Error(400, "The end time must be after the start time.");
        if ((ends - starts).TotalMinutes < exam.DurationMinutes)
            return this.Error(400, $"The window must be at least {exam.DurationMinutes} minutes (the exam duration).");

        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE exams SET status = 'SCHEDULED', starts_at = @starts, ends_at = @ends, updated_at = now()
            WHERE id = @id
            """,
            new { id, starts, ends }
        );
        await notifications.NotifyCourseStudentsAsync(
            exam.CourseId,
            new NotificationRequest(
                "EXAM",
                "Exam scheduled",
                $"{exam.Title} ({exam.CourseTitle}) opens on {starts:yyyy-MM-dd HH:mm} UTC.",
                "/student/exams",
                "EXAM",
                id,
                Email: true
            )
        );
        return Ok(await assessmentStore.ExamAsync(id));
    }

    /// <summary>Back to DRAFT, only before the exam starts.</summary>
    [HttpPost("exams/{id:int}/unschedule")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Unschedule(int id)
    {
        var exam = await assessmentStore.ExamAsync(id);
        if (exam is null || !await access.IsCourseLecturerAsync(exam.CourseId, User.GetUserId()))
            return NotFound();
        if (exam.Phase != "UPCOMING")
            return this.Error(
                409,
                "Only a scheduled exam that has not started can go back to draft.",
                ErrorCodes.InvalidState
            );
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE exams SET status = 'DRAFT', starts_at = NULL, ends_at = NULL, updated_at = now()
            WHERE id = @id
            """,
            new { id }
        );
        return Ok(await assessmentStore.ExamAsync(id));
    }
}
