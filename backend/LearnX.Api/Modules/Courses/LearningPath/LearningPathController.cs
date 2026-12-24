namespace LearnX.Api.Modules.Courses;

/// <summary>The learning path of a student: the stops of one course, and the progress in all courses.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Student)]
public sealed class LearningPathController(CourseAccess access, LearningPathStore store) : ControllerBase
{
    /// <summary>GET /api/courses/{id}/path: every topic with my progress and my stars.</summary>
    [HttpGet("courses/{courseId:int}/path")]
    public async Task<IActionResult> Path(int courseId)
    {
        var me = User.GetUserId();
        if (!await access.CanViewCourseAsync(courseId, me, Roles.Student))
            return NotFound();
        var stops = await store.StopsAsync(courseId, me);
        return Ok(
            stops.Select(s => new PathStop(
                s.TopicId, s.MaterialCount, s.DoneCount, s.PracticeCount, s.BestPractice, s.FlashcardSets,
                LearningPathRules.Stars(s)
            ))
        );
    }

    /// <summary>GET /api/me/courses/progress: how many materials I finished in each course.</summary>
    [HttpGet("me/courses/progress")]
    public async Task<IEnumerable<CourseProgress>> Progress() => await store.ProgressAsync(User.GetUserId());
}
