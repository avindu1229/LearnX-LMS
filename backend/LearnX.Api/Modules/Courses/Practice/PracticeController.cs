using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Practice questions made by the AI: create a set, list my sets and open one.
/// The answers stay on the server until the student has checked the set.
/// </summary>
[ApiController]
[Route("api/ai/practice")]
[Authorize(Roles = Roles.Student)]
public sealed class PracticeController(
    CourseAccess access, TopicAccess topicAccess, PracticeGenerator practiceGenerator, PracticeSaver practiceSaver,
    PracticeStore practiceStore, NpgsqlDataSource db
) : ControllerBase
{
    /// <summary>Asks the AI for new practice questions.</summary>
    [HttpPost]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> Create(PracticeInput input)
    {
        var me = User.GetUserId();
        if (!await access.IsEnrolledAsync(input.CourseId, me))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(input.TopicId) != input.CourseId)
            return this.Error(400, "Choose a topic of this course.");
        if (!await topicAccess.CanOpenAsync(input.TopicId, me, Roles.Student))
            return NotFound();

        var questions = await practiceGenerator.AskAiForQuestionsAsync(input, me, User.GetRole());
        var setId = await practiceSaver.SaveSetAsync(input, questions, me);
        return StatusCode(201, await practiceStore.LoadAsync(setId, me));
    }

    /// <summary>My earlier practice sets.</summary>
    [HttpGet]
    public async Task<PagedResult<object>> List([FromQuery] int? courseId, [FromQuery] PageQuery paging)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>(
            """
            SELECT count(*)::int FROM practice_sets WHERE student_id = @me
              AND (@courseId::int IS NULL OR course_id = @courseId)
            """,
            new { me, courseId }
        );
        var rows = await conn.QueryAsync<PracticeSetRow>(
            PracticeStore.SetSelect
                + " WHERE s.student_id = @me AND (@courseId::int IS NULL OR s.course_id = @courseId) ORDER BY s.created_at DESC LIMIT @Limit OFFSET @Offset",
            new { me, courseId, paging.Limit, paging.Offset }
        );
        return paging.ToResult(rows.Select(r => (object)PracticeStore.ToDto(r, [])).ToList(), total);
    }

    /// <summary>One practice set with its questions.</summary>
    [HttpGet("{setId:int}")]
    public async Task<IActionResult> Get(int setId)
    {
        var set = await practiceStore.LoadAsync(setId, User.GetUserId());
        return set is null ? NotFound() : Ok(set);
    }
}
