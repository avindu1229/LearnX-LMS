using System.Text.Json;

namespace LearnX.Api.Modules.Courses;

/// <summary>Reads and saves AI chats in the database.</summary>
public sealed class ConversationStore(NpgsqlDataSource db)
{
    /// <summary>One chat of this student, or null.</summary>
    public async Task<ConversationRow?> LoadAsync(int id, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<ConversationRow>(
            """
            SELECT a.id, a.course_id, c.title AS course_title, a.mode, a.language, a.title, a.created_at,
                a.updated_at
            FROM ai_conversations a LEFT JOIN courses c ON c.id = a.course_id WHERE a.id = @id
              AND a.user_id = @me
            """,
            new { id, me }
        );
    }

    /// <summary>The last 6 messages as plain text, so the AI remembers what was said before.</summary>
    public async Task<string> HistoryTextAsync(int conversationId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var newestFirst = await conn.QueryAsync<MessageRow>(
            """
            SELECT role, content FROM ai_messages WHERE conversation_id = @conversationId ORDER BY id DESC
            LIMIT 6
            """,
            new { conversationId }
        );
        var lines = newestFirst
            .Reverse()
            .Select(m => $"{(m.Role == "USER" ? "Student" : "Tutor")}: {Trim(m.Content, 600)}")
            .ToList();
        return lines.Count == 0 ? "" : "Earlier in this chat:\n" + string.Join("\n", lines) + "\n\n";
    }

    /// <summary>Saves the question and the answer together. The first question becomes the chat title.</summary>
    public async Task<(MessageRow Question, MessageRow Answer)> SaveMessagesAsync(
        int id, string question, string answer, List<SourceDto> sources
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var questionRow = await conn.QuerySingleAsync<MessageRow>(
            """
            INSERT INTO ai_messages (conversation_id, role, content) VALUES (@id, 'USER', @question)
            RETURNING id, role, content, sources::text AS sources, created_at
            """,
            new { id, question },
            tx
        );
        var answerRow = await conn.QuerySingleAsync<MessageRow>(
            """
            INSERT INTO ai_messages (conversation_id, role, content, sources)
            VALUES (@id, 'ASSISTANT', @answer, @json::jsonb)
            RETURNING id, role, content, sources::text AS sources, created_at
            """,
            new
            {
                id,
                answer,
                json = JsonSerializer.Serialize(sources, WebJson.Options),
            },
            tx
        );
        await conn.ExecuteAsync(
            """
            UPDATE ai_conversations SET updated_at = now(),
                   title = CASE WHEN title = 'New chat' THEN left(@question, 100) ELSE title END
            WHERE id = @id
            """,
            new { id, question },
            tx
        );
        await tx.CommitAsync();
        return (questionRow, answerRow);
    }

    /// <summary>The version that goes to the browser.</summary>
    public static ChatMessageDto ToDto(MessageRow m) =>
        new(
            m.Id,
            m.Role,
            m.Content,
            JsonSerializer.Deserialize<List<SourceDto>>(m.Sources, WebJson.Options) ?? [],
            m.CreatedAt
        );

    /// <summary>Cuts a long text and adds "…".</summary>
    private static string Trim(string s, int max) => s.Length > max ? s[..max] + "…" : s;
}
