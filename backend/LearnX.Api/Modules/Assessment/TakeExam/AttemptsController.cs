using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Start an exam, open it again and submit it.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Student)]
public sealed class AttemptsController(
    AssessmentStore assessmentStore, CourseAccess access, AttemptCloser attemptCloser,
    AttemptReader attemptReader, AttemptStarter attemptStarter, AttemptAccess attemptAccess
) : ControllerBase
{
    /// <summary>Starts a new attempt, or returns the one already running (200). The question and option order is fixed per attempt.</summary>
    [HttpPost("exams/{examId:int}/attempts")]
    public async Task<IActionResult> Start(int examId)
    {
        var me = User.GetUserId();
        var exam = await assessmentStore.ExamAsync(examId);
        if (
            exam is null
            || exam.Status is not ("SCHEDULED" or "CANCELLED")
            || !await access.IsEnrolledAsync(exam.CourseId, me)
        )
            return NotFound();

        if (await assessmentStore.OpenAttemptAsync(examId, me) is { } running)
        {
            running = await attemptCloser.RefreshAsync(running);
            if (running!.Status == "IN_PROGRESS")
                return Ok(await attemptReader.AttemptDtoAsync(running, exam.Title));
        }
        if (exam.Phase != "OPEN")
            return this.Error(409, "This exam is not open now.", ErrorCodes.InvalidState);

        var used = await attemptStarter.CountAttemptsAsync(examId, me);
        if (used >= exam.AllowedAttempts)
            return this.Error(409, "You have used all your attempts for this exam.", ErrorCodes.InvalidState);

        if (await attemptStarter.CreateAttemptAsync(exam, me, used + 1) is { } attemptId)
            return StatusCode(
                201,
                await attemptReader.AttemptDtoAsync((await assessmentStore.AttemptAsync(attemptId))!, exam.Title)
            );

        // Two clicks at the same moment: give back the attempt the other request created.
        var other = await assessmentStore.OpenAttemptAsync(examId, me);
        return other is null
            ? this.Error(409, "Please try again.", ErrorCodes.InvalidState)
            : Ok(await attemptReader.AttemptDtoAsync(other, exam.Title));
    }

    /// <summary>The exam room: questions, my answers and the time left.</summary>
    [HttpGet("attempts/{attemptId:int}")]
    public async Task<IActionResult> GetAttempt(int attemptId)
    {
        var attempt = await attemptAccess.OwnAttemptAsync(attemptId, User);
        if (attempt is null)
            return NotFound();
        attempt = await attemptCloser.RefreshAsync(attempt);
        var exam = await assessmentStore.ExamAsync(attempt!.ExamId);
        return Ok(await attemptReader.AttemptDtoAsync(attempt, exam!.Title));
    }

    /// <summary>The student hands in the exam.</summary>
    [HttpPost("attempts/{attemptId:int}/submit")]
    public async Task<IActionResult> Submit(int attemptId)
    {
        var attempt = await attemptAccess.OwnAttemptAsync(attemptId, User);
        if (attempt is null)
            return NotFound();
        if (attempt.Status == "IN_PROGRESS")
        {
            var late = DateTime.UtcNow > attempt.ExpiresAt.AddSeconds(AttemptCloser.GraceSeconds);
            await attemptCloser.FinalizeAsync(attemptId, automatic: late);
            attempt = await assessmentStore.AttemptAsync(attemptId);
        }
        return Ok(new { status = attempt!.Status, submittedAt = attempt.SubmittedAt });
    }
}
