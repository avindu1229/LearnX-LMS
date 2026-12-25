namespace LearnX.Api.Modules.Analytics;

/// <summary>The student's own marks of every kind, for the charts of "My performance".</summary>
[ApiController]
[Route("api/me/marks")]
[Authorize(Roles = Roles.Student)]
public sealed class MarksController(StudentMarks marks, WaitingExams waitingExams) : ControllerBase
{
    /// <summary>My marks, the oldest first, and the exams that still wait for a mark.</summary>
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] int? courseId)
    {
        var me = User.GetUserId();
        return Ok(new
        {
            marks = await marks.AllAsync(me, courseId),
            waiting = await waitingExams.OfStudentAsync(me, courseId),
        });
    }
}
