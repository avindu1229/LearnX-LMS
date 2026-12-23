namespace LearnX.Api.Modules.Courses;

/// <summary>One AI chat: open it or delete it.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class ConversationController(ConversationStore conversationStore, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>One chat with all messages.</summary>
    [HttpGet("ai/conversations/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var me = User.GetUserId();
        var conv = await conversationStore.LoadAsync(id, me);
        if (conv is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var messages = await conn.QueryAsync<MessageRow>(
            """
            SELECT id, role, content, sources::text AS sources, created_at FROM ai_messages
            WHERE conversation_id = @id ORDER BY id
            """,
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

    /// <summary>Removes a chat.</summary>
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
