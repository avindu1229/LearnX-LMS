using LearnX.Api.Common.Files;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Open learning materials: list, view and download.
/// Students only see PUBLISHED materials of the months that are open for them.
/// </summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class MaterialsController(
    CourseAccess access, TopicAccess topicAccess, NpgsqlDataSource db, MaterialAccess materialAccess,
    MaterialStore materialStore, IFileStorage files, ILearningResources resources
) : ControllerBase
{
    /// <summary>The materials of a course.</summary>
    [HttpGet("courses/{courseId:int}/materials")]
    public async Task<IActionResult> List(
        int courseId,
        [FromQuery] int? topicId,
        [FromQuery] string? language,
        [FromQuery] string? status
    )
    {
        var me = User.GetUserId();
        if (!await access.CanViewCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        var student = User.IsInRole(Roles.Student);
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<MaterialRow>(
            MaterialStore.MaterialSelect
                + " "
                + """
                 WHERE m.course_id = @courseId
                   AND (@topicId::int IS NULL OR m.topic_id = @topicId)
                   AND (@language::text IS NULL OR m.language = @language)
                   AND (CASE WHEN @student THEN m.status = 'PUBLISHED'
                             WHEN @status::text IS NULL THEN m.status <> 'ARCHIVED' ELSE m.status = @status END)
                   AND (NOT @student OR can_open_topic(@studentId, m.topic_id))
                 ORDER BY t.order_no, m.uploaded_at
                """,
            new
            {
                courseId,
                topicId,
                language,
                status,
                student,
                studentId = student ? me : (int?)null,
            }
        );
        return Ok(rows.Select(r => r.ToDto(false)));
    }

    /// <summary>One material. For a NOTE the text is included. A student opening it counts as "last opened" (Continue learning).</summary>
    [HttpGet("materials/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var row = await materialAccess.LoadForViewAsync(id, User);
        if (row is null)
            return NotFound();
        if (User.IsInRole(Roles.Student))
            await materialStore.TouchAsync(User.GetUserId(), id);
        return Ok(row.ToDto(true));
    }

    /// <summary>The file itself, only after the access check. PDFs open in the browser.</summary>
    [HttpGet("materials/{id:int}/download")]
    public async Task<IActionResult> Download(int id)
    {
        var row = await materialAccess.LoadForViewAsync(id, User);
        if (row is null)
            return NotFound();
        if (row.FileId is not int fileId)
            return NotFound();
        var opened = await files.OpenAsync(fileId);
        if (opened is null)
            return NotFound();
        if (User.IsInRole(Roles.Student))
            await materialStore.TouchAsync(User.GetUserId(), id);
        return this.FileResult(opened.Value.Content, opened.Value.Info);
    }

    /// <summary>What a student can use to learn one topic.</summary>
    [HttpGet("topics/{topicId:int}/resources")]
    public async Task<IActionResult> TopicResources(int topicId, [FromQuery] string? language)
    {
        if (!await topicAccess.CanOpenAsync(topicId, User.GetUserId(), User.GetRole()))
            return NotFound();
        return Ok(await resources.ForTopicAsync(topicId, language is "SI" or "BI" ? language : "EN"));
    }
}
