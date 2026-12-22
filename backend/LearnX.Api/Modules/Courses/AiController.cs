using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Dapper;
using LearnX.Api.Common.Ai;
using LearnX.Api.Common.Engagement;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Npgsql;

namespace LearnX.Api.Modules.Courses;

public sealed record NewConversationInput(
    [Required, RegularExpression("^(TUTOR|COURSE)$")] string Mode,
    int? CourseId,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [StringLength(100)] string? Title
);

public sealed record NewMessageInput(
    [Required, StringLength(2000, MinimumLength = 1)] string Content,
    int? TopicId,
    [RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string? Language
);

public sealed record SummaryInput(
    [Range(1, int.MaxValue)] int CourseId,
    int? MaterialId,
    int? TopicId,
    [Required, RegularExpression("^(SHORT|MEDIUM|DETAILED)$")] string Length,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language
);

public sealed class ConversationRow
{
    public int Id { get; init; }
    public int? CourseId { get; init; }
    public string? CourseTitle { get; init; }
    public string Mode { get; init; } = "";
    public string Language { get; init; } = "";
    public string Title { get; init; } = "";
    public DateTime CreatedAt { get; init; }
    public DateTime UpdatedAt { get; init; }
}

public sealed class MessageRow
{
    public int Id { get; init; }
    public string Role { get; init; } = "";
    public string Content { get; init; } = "";
    public string Sources { get; init; } = "[]";
    public DateTime CreatedAt { get; init; }
}

public sealed record ChatMessageDto(
    int Id, string Role, string Content, IReadOnlyList<SourceDto> Sources, DateTime CreatedAt
);

/// <summary>
/// Module 2: AI tutor, Ask My Course and summaries (API_CONTRACT.md §7.5–7.6).
/// Conversations belong to one user; nobody else can read them (not even admins).
/// Prompts never contain names, emails or student numbers.
/// </summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class AiController(
    NpgsqlDataSource db, IAiService ai, AiOptions options, CourseAccess access, CourseSearch search,
    IEngagementService engagement
) : ControllerBase
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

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
        return StatusCode(201, await LoadAsync(id, me));
    }

    [HttpGet("ai/conversations/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var me = User.GetUserId();
        var conv = await LoadAsync(id, me);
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
                messages = messages.Select(ToDto),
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

    /// <summary>Ask a question. COURSE mode answers only from the course's published materials and returns the sources.</summary>
    [HttpPost("ai/conversations/{id:int}/messages")]
    [Authorize(Roles = Roles.StudentOrLecturer)]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> Send(int id, NewMessageInput input)
    {
        var me = User.GetUserId();
        var role = User.GetRole();
        var conv = await LoadAsync(id, me);
        if (conv is null)
            return NotFound();
        // Access is checked again on every message: an enrolment may have ended since the chat started.
        if (conv.CourseId is int courseId && !await access.CanViewCourseAsync(courseId, me, role))
            return this.Error(403, "You no longer have access to this course.", ErrorCodes.NotEnrolled);
        if (
            input.TopicId is int topicId
            && (conv.CourseId is null || await access.GetCourseIdForTopicAsync(topicId) != conv.CourseId)
        )
            return this.Error(400, "Choose a topic of this course.");

        var lang = input.Language ?? conv.Language;
        await using var conn = await db.OpenConnectionAsync();
        var history = (
            await conn.QueryAsync<MessageRow>(
                "SELECT role, content FROM ai_messages WHERE conversation_id = @id ORDER BY id DESC LIMIT 6",
                new { id }
            )
        )
            .Reverse()
            .ToList();
        var historyText =
            history.Count == 0
                ? ""
                : "Earlier in this chat:\n"
                    + string.Join(
                        "\n",
                        history.Select(h => $"{(h.Role == "USER" ? "Student" : "Tutor")}: {Trim(h.Content, 600)}")
                    )
                    + "\n\n";

        string answer;
        var sources = new List<SourceDto>();
        if (conv.Mode == "COURSE")
        {
            var hits = await search.SearchAsync(conv.CourseId!.Value, input.Content, input.TopicId);
            if (hits.Count == 0)
            {
                var hint = await ai.RunAsync(
                    me,
                    role,
                    new AiRequest(
                        AiFeature.AskCourse,
                        AiPrompts.Tutor(lang),
                        $"{historyText}The student's question could not be found in the course materials. Say that briefly, then give one short general hint.\nQuestion: {input.Content}",
                        MaxOutputTokens: 400
                    )
                );
                answer = "I couldn't find this in the course materials.\n\n" + hint.Text;
            }
            else
            {
                var result = await ai.RunAsync(
                    me,
                    role,
                    new AiRequest(
                        AiFeature.AskCourse,
                        AiPrompts.AskCourse(lang),
                        $"{historyText}Question: {input.Content}",
                        CourseSearch.Numbered(hits),
                        MaxOutputTokens: 800
                    )
                );
                answer = result.Text;
                sources = hits.Select(CourseSearch.ToSource).ToList();
            }
        }
        else
        {
            var context = "";
            if (conv.CourseId is int cid)
            {
                // Tutor mode only gets the course title and topic names, never other people's data.
                var info = await conn.QuerySingleAsync<(string Title, string? Topics)>(
                    """
                    SELECT c.title, string_agg(t.name, ', ' ORDER BY t.order_no) FROM courses c LEFT JOIN course_topics t ON t.course_id = c.id
                    WHERE c.id = @cid GROUP BY c.title
                    """,
                    new { cid }
                );
                context = $"The student is studying the course \"{info.Title}\" (topics: {info.Topics}).\n";
            }
            var result = await ai.RunAsync(
                me,
                role,
                new AiRequest(
                    AiFeature.Tutor,
                    AiPrompts.Tutor(lang),
                    $"{context}{historyText}Question: {input.Content}",
                    MaxOutputTokens: 800
                )
            );
            answer = result.Text;
        }

        await using var tx = await conn.BeginTransactionAsync();
        var userMsg = await conn.QuerySingleAsync<MessageRow>(
            "INSERT INTO ai_messages (conversation_id, role, content) VALUES (@id, 'USER', @c) RETURNING id, role, content, sources::text AS sources, created_at",
            new { id, c = input.Content.Trim() },
            tx
        );
        var aiMsg = await conn.QuerySingleAsync<MessageRow>(
            """
            INSERT INTO ai_messages (conversation_id, role, content, sources) VALUES (@id, 'ASSISTANT', @c, @s::jsonb)
            RETURNING id, role, content, sources::text AS sources, created_at
            """,
            new
            {
                id,
                c = answer,
                s = JsonSerializer.Serialize(sources, Json),
            },
            tx
        );
        await conn.ExecuteAsync(
            """
            UPDATE ai_conversations SET updated_at = now(), title = CASE WHEN title = 'New chat' THEN left(@t, 100) ELSE title END WHERE id = @id
            """,
            new { id, t = input.Content.Trim() },
            tx
        );
        await tx.CommitAsync();

        if (role == Roles.Student)
            await engagement.RecordActivityAsync(
                me, LearningActivity.TutorQuestion, "AI_MESSAGE", userMsg.Id, conv.CourseId
            );
        return Ok(new { userMessage = ToDto(userMsg), assistantMessage = ToDto(aiMsg) });
    }

    [HttpGet("ai/usage")]
    public async Task<AiUsage> Usage() => await ai.GetUsageAsync(User.GetUserId(), User.GetRole());

    /// <summary>Admin AI panel: provider and model names and today's counts. Never the API key.</summary>
    [HttpGet("admin/ai/status")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Status()
    {
        await using var conn = await db.OpenConnectionAsync();
        var counts = await conn.QuerySingleAsync<(int Calls, int Failures)>(
            """
            SELECT count(*) FILTER (WHERE success)::int, count(*) FILTER (WHERE NOT success)::int
            FROM ai_usage WHERE created_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Colombo') AT TIME ZONE 'Asia/Colombo'
            """
        );
        return Ok(
            new
            {
                provider = ai.ProviderName,
                model = options.UseMock ? MockAiProvider.ModelName : options.Model,
                fallbackModel = options.UseMock ? null : options.FallbackModel,
                configured = !options.UseMock,
                callsToday = counts.Calls,
                failuresToday = counts.Failures,
            }
        );
    }

    /// <summary>AI summary of one material or a whole topic. Cached per material/topic + length + language.</summary>
    [HttpPost("ai/summary")]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> Summary(SummaryInput input)
    {
        var me = User.GetUserId();
        if ((input.MaterialId is null) == (input.TopicId is null))
            return this.Error(400, "Choose a material or a topic.");
        if (!await access.CanViewCourseAsync(input.CourseId, me, User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var belongs = input.MaterialId is int mid
            ? await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS (SELECT 1 FROM course_materials WHERE id = @mid AND course_id = @CourseId AND status = 'PUBLISHED')",
                new { mid, input.CourseId }
            )
            : await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS (SELECT 1 FROM course_topics WHERE id = @TopicId AND course_id = @CourseId)",
                new { input.TopicId, input.CourseId }
            );
        if (!belongs)
            return NotFound();

        var cached = await conn.QuerySingleOrDefaultAsync<(string Summary, string Sources)?>(
            """
            SELECT summary, sources::text FROM ai_summaries
            WHERE (material_id = @MaterialId OR topic_id = @TopicId) AND length = @Length AND language = @Language
            """,
            new { input.MaterialId, input.TopicId, input.Length, input.Language }
        );
        if (cached is { } c)
            return Ok(
                new
                {
                    summary = c.Summary,
                    sources = JsonSerializer.Deserialize<List<SourceDto>>(c.Sources, Json),
                    cached = true,
                }
            );

        var (text, sections) = await search.TextForAsync(input.MaterialId, input.TopicId);
        if (text.Length == 0)
            return this.Error(409, "There is no readable text to summarise yet.", ErrorCodes.InvalidState);
        var result = await ai.RunAsync(
            me,
            User.GetRole(),
            new AiRequest(
                AiFeature.Summary,
                AiPrompts.Summary(input.Length, input.Language),
                "Summarise this for revision.",
                text,
                MaxOutputTokens: input.Length == "DETAILED" ? 1500 : 700
            )
        );
        var sources = sections.Take(5).Select(CourseSearch.ToSource).ToList();
        await conn.ExecuteAsync(
            """
            INSERT INTO ai_summaries (material_id, topic_id, length, language, summary, sources) VALUES (@MaterialId, @TopicId, @Length, @Language, @s, @src::jsonb)
            ON CONFLICT DO NOTHING
            """,
            new
            {
                input.MaterialId,
                input.TopicId,
                input.Length,
                input.Language,
                s = result.Text,
                src = JsonSerializer.Serialize(sources, Json),
            }
        );
        return Ok(new { summary = result.Text, sources, cached = false });
    }

    private async Task<ConversationRow?> LoadAsync(int id, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<ConversationRow>(
            """
            SELECT a.id, a.course_id, c.title AS course_title, a.mode, a.language, a.title, a.created_at, a.updated_at
            FROM ai_conversations a LEFT JOIN courses c ON c.id = a.course_id WHERE a.id = @id AND a.user_id = @me
            """,
            new { id, me }
        );
    }

    private static ChatMessageDto ToDto(MessageRow m) =>
        new(m.Id, m.Role, m.Content, JsonSerializer.Deserialize<List<SourceDto>>(m.Sources, Json) ?? [], m.CreatedAt);

    private static string Trim(string s, int max) => s.Length > max ? s[..max] + "…" : s;
}
