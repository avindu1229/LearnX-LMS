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
        var history = await HistoryTextAsync(id);
        var (answer, sources) = conv.Mode == "COURSE"
            ? await AnswerFromCourseAsync(me, role, conv.CourseId!.Value, lang, history, input)
            : await AnswerAsTutorAsync(me, role, conv.CourseId, lang, history, input.Content);
        var (userMsg, aiMsg) = await SaveMessagesAsync(id, input.Content.Trim(), answer, sources);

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
        if (!await BelongsToCourseAsync(input))
            return NotFound();

        if (await FindSavedAsync(input) is { } saved)
        {
            var savedSources = JsonSerializer.Deserialize<List<SourceDto>>(saved.Sources, Json);
            return Ok(new { summary = saved.Summary, sources = savedSources, cached = true });
        }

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
        await SaveSummaryAsync(input, result.Text, sources);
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

    /// <summary>The last 6 messages as plain text, so the AI remembers what was said before.</summary>
    private async Task<string> HistoryTextAsync(int conversationId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var newestFirst = await conn.QueryAsync<MessageRow>(
            "SELECT role, content FROM ai_messages WHERE conversation_id = @conversationId ORDER BY id DESC LIMIT 6",
            new { conversationId }
        );
        var lines = newestFirst
            .Reverse()
            .Select(m => $"{(m.Role == "USER" ? "Student" : "Tutor")}: {Trim(m.Content, 600)}")
            .ToList();
        return lines.Count == 0 ? "" : "Earlier in this chat:\n" + string.Join("\n", lines) + "\n\n";
    }

    /// <summary>
    /// Ask My Course: search the materials first, then let the AI answer only from what was found.
    /// When nothing is found we say so honestly and give a short general hint.
    /// </summary>
    private async Task<(string Answer, List<SourceDto> Sources)> AnswerFromCourseAsync(
        int me, string role, int courseId, string lang, string history, NewMessageInput input
    )
    {
        var hits = await search.SearchAsync(courseId, input.Content, input.TopicId);
        if (hits.Count == 0)
        {
            var hintPrompt =
                $"{history}The student's question could not be found in the course materials. "
                + $"Say that briefly, then give one short general hint.\nQuestion: {input.Content}";
            var hint = await ai.RunAsync(
                me,
                role,
                new AiRequest(AiFeature.AskCourse, AiPrompts.Tutor(lang), hintPrompt, MaxOutputTokens: 400)
            );
            return ("I couldn't find this in the course materials.\n\n" + hint.Text, []);
        }

        var request = new AiRequest(
            AiFeature.AskCourse,
            AiPrompts.AskCourse(lang),
            $"{history}Question: {input.Content}",
            CourseSearch.Numbered(hits),
            MaxOutputTokens: 800
        );
        var result = await ai.RunAsync(me, role, request);
        return (result.Text, hits.Select(CourseSearch.ToSource).ToList());
    }

    /// <summary>AI tutor: a general teacher. It has no sources because it does not read the materials.</summary>
    private async Task<(string Answer, List<SourceDto> Sources)> AnswerAsTutorAsync(
        int me, string role, int? courseId, string lang, string history, string question
    )
    {
        var context = courseId is int id ? await CourseContextAsync(id) : "";
        var request = new AiRequest(
            AiFeature.Tutor,
            AiPrompts.Tutor(lang),
            $"{context}{history}Question: {question}",
            MaxOutputTokens: 800
        );
        var result = await ai.RunAsync(me, role, request);
        return (result.Text, []);
    }

    /// <summary>Tutor mode only gets the course title and topic names, never other people's data.</summary>
    private async Task<string> CourseContextAsync(int courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var info = await conn.QuerySingleAsync<(string Title, string? Topics)>(
            """
            SELECT c.title, string_agg(t.name, ', ' ORDER BY t.order_no)
            FROM courses c LEFT JOIN course_topics t ON t.course_id = c.id
            WHERE c.id = @courseId GROUP BY c.title
            """,
            new { courseId }
        );
        return $"The student is studying the course \"{info.Title}\" (topics: {info.Topics}).\n";
    }

    /// <summary>Saves the question and the answer together. The first question becomes the chat title.</summary>
    private async Task<(MessageRow Question, MessageRow Answer)> SaveMessagesAsync(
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
            INSERT INTO ai_messages (conversation_id, role, content, sources) VALUES (@id, 'ASSISTANT', @answer, @json::jsonb)
            RETURNING id, role, content, sources::text AS sources, created_at
            """,
            new { id, answer, json = JsonSerializer.Serialize(sources, Json) },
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

    /// <summary>True when the material (published) or the topic is really part of this course.</summary>
    private async Task<bool> BelongsToCourseAsync(SummaryInput input)
    {
        await using var conn = await db.OpenConnectionAsync();
        var sql = input.MaterialId is not null
            ? """
              SELECT EXISTS (SELECT 1 FROM course_materials
                             WHERE id = @MaterialId AND course_id = @CourseId AND status = 'PUBLISHED')
              """
            : "SELECT EXISTS (SELECT 1 FROM course_topics WHERE id = @TopicId AND course_id = @CourseId)";
        return await conn.ExecuteScalarAsync<bool>(sql, new { input.MaterialId, input.TopicId, input.CourseId });
    }

    /// <summary>A summary we already made for the same text, length and language; null if there is none.</summary>
    private async Task<(string Summary, string Sources)?> FindSavedAsync(SummaryInput input)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<(string Summary, string Sources)?>(
            """
            SELECT summary, sources::text FROM ai_summaries
            WHERE (material_id = @MaterialId OR topic_id = @TopicId) AND length = @Length AND language = @Language
            """,
            new { input.MaterialId, input.TopicId, input.Length, input.Language }
        );
    }

    /// <summary>Keeps the summary, so the next student gets it without using the AI again.</summary>
    private async Task SaveSummaryAsync(SummaryInput input, string summary, List<SourceDto> sources)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            INSERT INTO ai_summaries (material_id, topic_id, length, language, summary, sources)
            VALUES (@MaterialId, @TopicId, @Length, @Language, @summary, @json::jsonb)
            ON CONFLICT DO NOTHING
            """,
            new
            {
                input.MaterialId, input.TopicId, input.Length, input.Language, summary,
                json = JsonSerializer.Serialize(sources, Json),
            }
        );
    }
}
