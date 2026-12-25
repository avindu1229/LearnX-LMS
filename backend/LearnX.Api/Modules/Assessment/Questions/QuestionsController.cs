using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Question bank: list, open and add questions.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class QuestionsController(
    CourseAccess access, NpgsqlDataSource db, QuestionStore questionStore, QuestionSaver questionSaver
) : ControllerBase
{
    /// <summary>The question bank of a course, with filters.</summary>
    [HttpGet("courses/{courseId:int}/questions")]
    public async Task<IActionResult> List(
        int courseId,
        [FromQuery] int? topicId,
        [FromQuery] string? type,
        [FromQuery] string? difficulty,
        [FromQuery] string? status,
        [FromQuery] string? language,
        [FromQuery] string? search,
        [FromQuery] PageQuery paging
    )
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        const string where = """
             WHERE q.course_id = @courseId AND (@topicId::int IS NULL OR q.topic_id = @topicId)
               AND (@type::text IS NULL OR q.question_type = @type)
                 AND (@difficulty::text IS NULL OR q.difficulty = @difficulty)
               AND (CASE WHEN @status::text IS NULL THEN q.status <> 'ARCHIVED' ELSE q.status = @status END)
               AND (@language::text IS NULL OR q.language = @language)
               AND (@search::text IS NULL OR q.question_text ILIKE '%' || @search || '%')
            """;
        var p = new
        {
            courseId,
            topicId,
            type = TextInput.Clean(type),
            difficulty = TextInput.Clean(difficulty),
            status = TextInput.Clean(status),
            language = TextInput.Clean(language),
            search = TextInput.Clean(search),
            paging.Limit,
            paging.Offset,
        };
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>("SELECT count(*)::int FROM questions q " + where, p);
        var rows = (
            await conn.QueryAsync<QuestionRow>(
                QuestionStore.QuestionSelect
                    + " "
                    + where
                    + " ORDER BY q.created_at DESC, q.id DESC LIMIT @Limit OFFSET @Offset",
                p
            )
        ).AsList();
        var options = await QuestionStore.OptionsAsync(conn, rows.Select(r => r.Id).ToArray());
        return Ok(paging.ToResult(rows.Select(r => QuestionStore.ToDto(r, options)).ToList(), total));
    }

    /// <summary>One question.</summary>
    [HttpGet("questions/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var q = await questionStore.LoadAsync(id);
        if (q is null || !await access.CanManageCourseAsync(q.CourseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        return Ok(QuestionStore.ToDto(q, await QuestionStore.OptionsAsync(conn, [id])));
    }

    /// <summary>Adds a question.</summary>
    [HttpPost("courses/{courseId:int}/questions")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Create(int courseId, QuestionInput input)
    {
        var me = User.GetUserId();
        if (!await access.IsCourseLecturerAsync(courseId, me))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(input.TopicId) != courseId)
            return this.Error(400, "Choose a topic of this course.");
        if (QuestionSaver.Validate(input) is { } error)
            return this.Error(400, error);
        var id = await questionSaver.InsertAsync(courseId, input, me, "MANUAL");
        return StatusCode(201, await questionStore.DtoAsync(id));
    }
}
