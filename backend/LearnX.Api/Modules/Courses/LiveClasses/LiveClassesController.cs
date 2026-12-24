namespace LearnX.Api.Modules.Courses;

/// <summary>The lists of live classes.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class LiveClassesController(CourseAccess access, LiveClassStore store) : ControllerBase
{
    /// <summary>GET /api/courses/{id}/live-classes: the next classes of a course.</summary>
    [HttpGet("courses/{courseId:int}/live-classes")]
    public async Task<IActionResult> OfCourse(int courseId)
    {
        if (!await access.CanViewCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        return Ok(await store.OfCourseAsync(courseId, User.IsInRole(Roles.Student) ? User.GetUserId() : null));
    }

    /// <summary>GET /api/me/live-classes: the next classes I can join, in all my courses.</summary>
    [HttpGet("me/live-classes")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Mine() => Ok(await store.OfStudentAsync(User.GetUserId()));
}
