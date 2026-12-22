namespace LearnX.Api.Modules.Courses;

/// <summary>
/// The user's AI chats: list, start, open and delete.
/// A chat belongs to one user. Nobody else can read it, not even an admin.
/// </summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class ConversationsController(
    NpgsqlDataSource db, CourseAccess access, ConversationStore conversationStore
) : ControllerBase
{
    [HttpGet("ai/conversations")]
    [Authorize(Roles = Roles.StudentOrLecturer)]
    public async Task<IEnumerable<ConversationRow>> Conversations([FromQuery] int? courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<ConversationRow>(
            """
            SELECT a.id, a.course_id, c.title AS course_title, a.mode, a.language, a.title, a.created_at, a.updated_at
            FROM ai_conversations a LEFT JOIN courses c ON c.id = a.course_id
            WHERE a.user_id = @me AND (@courseId::int IS NULL OR a.course_id = @courseId)
            ORDER BY a.updated_at DESC LIMIT 50
            """,
            new { me = User.GetUserId(), courseId }
        );
    }

    [HttpPost("ai/conversations")]
    [Authorize(Roles = Roles.StudentOrLecturer)]
    public async Task<IActionResult> Create(NewConversationInput input)
    {
        var me = User.GetUserId();
        if (input.Mode == "COURSE" && input.CourseId is null)
            return this.Error(400, "Choose a course to ask about.");
        if (input.CourseId is int cid && !await access.CanViewCourseAsync(cid, me, User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO ai_conversations (user_id, course_id, mode, language, title) VALUES (@me, @CourseId, @Mode, @Language, @title) RETURNING id
            """,
            new
            {
                me,
                input.CourseId,
                input.Mode,
                input.Language,
                title = string.IsNullOrWhiteSpace(input.Title) ? "New chat" : input.Title.Trim(),
            }
        );
        return StatusCode(201, await conversationStore.LoadAsync(id, me));
    }

    [HttpGet("ai/conversations/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var me = User.GetUserId();
        var conv = await conversationStore.LoadAsync(id, me);
        if (conv is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var messages = await conn.QueryAsync<MessageRow>(
            "SELECT id, role, content, sources::text AS sources, created_at FROM ai_messages WHERE conversation_id = @id ORDER BY id",
            new { id }
        );
        return Ok(
            new
            {
                conv.Id,
                conv.CourseId,
                conv.CourseTitle,
                conv.Mode,
                conv.Language,
                conv.Title,
                conv.CreatedAt,
                conv.UpdatedAt,
                messages = messages.Select(ConversationStore.ToDto),
            }
        );
    }

    [HttpDelete("ai/conversations/{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        var n = await conn.ExecuteAsync(
            "DELETE FROM ai_conversations WHERE id = @id AND user_id = @me",
            new { id, me = User.GetUserId() }
        );
        return n == 0 ? NotFound() : NoContent();
    }
}
