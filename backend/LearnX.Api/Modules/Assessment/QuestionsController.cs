using System.Text.Json;
using System.Text.Json.Nodes;
using Dapper;
using LearnX.Api.Common.Ai;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Npgsql;

namespace LearnX.Api.Modules.Assessment;

/// <summary>
/// Module 3: question bank (API_CONTRACT.md §8.2). Only the course's lecturer manages it; admins may read.
/// AI drafts are always DRAFT and only APPROVED questions can go into an exam.
/// </summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class QuestionsController(NpgsqlDataSource db, CourseAccess access, IAiService ai, CourseSearch search)
    : ControllerBase
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private const string QuestionSelect = """
        SELECT q.id, q.course_id, q.topic_id, t.name AS topic_name, q.question_type, q.difficulty, q.marks, q.language, q.question_text,
               q.correct_answer, q.accepted_answers::text AS accepted_answers, q.model_answer, q.explanation, q.status, q.source, q.reject_reason,
               q.version, q.created_by AS created_by_id, u.full_name AS created_by_name, q.created_at, q.updated_at,
               (SELECT count(*)::int FROM exam_questions eq WHERE eq.question_id = q.id) AS used_in_exams
        FROM questions q JOIN course_topics t ON t.id = q.topic_id JOIN users u ON u.id = q.created_by
        """;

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
               AND (@type::text IS NULL OR q.question_type = @type) AND (@difficulty::text IS NULL OR q.difficulty = @difficulty)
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
                QuestionSelect + " " + where + " ORDER BY q.created_at DESC, q.id DESC LIMIT @Limit OFFSET @Offset",
                p
            )
        ).AsList();
        var options = await OptionsAsync(conn, rows.Select(r => r.Id).ToArray());
        return Ok(paging.ToResult(rows.Select(r => ToDto(r, options)).ToList(), total));
    }

    [HttpGet("questions/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var q = await LoadAsync(id);
        if (q is null || !await access.CanManageCourseAsync(q.CourseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        return Ok(ToDto(q, await OptionsAsync(conn, [id])));
    }

    [HttpPost("courses/{courseId:int}/questions")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Create(int courseId, QuestionInput input)
    {
        var me = User.GetUserId();
        if (!await access.IsCourseLecturerAsync(courseId, me))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(input.TopicId) != courseId)
            return this.Error(400, "Choose a topic of this course.");
        if (Validate(input) is { } error)
            return this.Error(400, error);
        var id = await InsertAsync(courseId, input, me, "MANUAL");
        return StatusCode(201, await DtoAsync(id));
    }

    /// <summary>Edits keep the old version. A question already used in an exam with attempts, or in a scheduled exam, cannot change.</summary>
    [HttpPut("questions/{id:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Update(int id, QuestionInput input)
    {
        var me = User.GetUserId();
        var q = await LoadAsync(id);
        if (q is null || !await access.IsCourseLecturerAsync(q.CourseId, me))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(input.TopicId) != q.CourseId)
            return this.Error(400, "Choose a topic of this course.");
        if (Validate(input) is { } error)
            return this.Error(400, error);
        await using var conn = await db.OpenConnectionAsync();
        if (await LockedAsync(conn, id))
            return this.Error(
                409,
                "This question is in a scheduled exam or already answered. Archive it and create a new one instead.",
                ErrorCodes.InUse
            );

        var before = ToDto(q, await OptionsAsync(conn, [id]));
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            "INSERT INTO question_versions (question_id, version, content, created_by) VALUES (@id, @Version, @content::jsonb, @me)",
            new
            {
                id,
                q.Version,
                content = JsonSerializer.Serialize(before, Json),
                me,
            },
            tx
        );
        await conn.ExecuteAsync(
            """
            UPDATE questions SET topic_id = @TopicId, question_type = @Type, difficulty = @Difficulty, marks = @Marks, language = @Language,
                   question_text = @Text, explanation = @Explanation, correct_answer = @correct, accepted_answers = @accepted::jsonb,
                   model_answer = @ModelAnswer, version = version + 1, updated_at = now(),
                   status = CASE WHEN status = 'APPROVED' THEN 'DRAFT' ELSE status END
            WHERE id = @id
            """,
            Params(id, input),
            tx
        );
        await conn.ExecuteAsync("DELETE FROM question_options WHERE question_id = @id", new { id }, tx);
        await InsertOptionsAsync(conn, tx, id, input);
        await tx.CommitAsync();
        return Ok(await DtoAsync(id));
    }

    [HttpPost("questions/{id:int}/status")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> SetStatus(int id, QuestionStatusInput input)
    {
        var q = await LoadAsync(id);
        if (q is null || !await access.IsCourseLecturerAsync(q.CourseId, User.GetUserId()))
            return NotFound();
        if (input.Status == "REJECTED" && string.IsNullOrWhiteSpace(input.Reason))
            return this.Error(400, "Give a reason for rejecting.");
        await using var conn = await db.OpenConnectionAsync();
        if (input.Status != "APPROVED" && await InScheduledExamAsync(conn, id))
            return this.Error(409, "This question is in a scheduled exam.", ErrorCodes.InUse);
        await conn.ExecuteAsync(
            "UPDATE questions SET status = @Status, reject_reason = @reason, updated_at = now() WHERE id = @id",
            new
            {
                id,
                input.Status,
                reason = input.Status == "REJECTED" ? input.Reason!.Trim() : null,
            }
        );
        return Ok(await DtoAsync(id));
    }

    [HttpPost("courses/{courseId:int}/questions/bulk-status")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> BulkStatus(int courseId, BulkStatusInput input)
    {
        if (!await access.IsCourseLecturerAsync(courseId, User.GetUserId()))
            return NotFound();
        if (input.Status == "REJECTED" && string.IsNullOrWhiteSpace(input.Reason))
            return this.Error(400, "Give a reason for rejecting.");
        await using var conn = await db.OpenConnectionAsync();
        var n = await conn.ExecuteAsync(
            """
            UPDATE questions SET status = @Status, reject_reason = CASE WHEN @Status = 'REJECTED' THEN @Reason END, updated_at = now()
            WHERE course_id = @courseId AND id = ANY(@QuestionIds)
              AND (@Status = 'APPROVED' OR NOT EXISTS (SELECT 1 FROM exam_questions eq JOIN exams e ON e.id = eq.exam_id
                                                       WHERE eq.question_id = questions.id AND e.status = 'SCHEDULED'))
            """,
            new { courseId, input.QuestionIds, input.Status, input.Reason }
        );
        return Ok(new { updated = n });
    }

    [HttpDelete("questions/{id:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Delete(int id)
    {
        var q = await LoadAsync(id);
        if (q is null || !await access.IsCourseLecturerAsync(q.CourseId, User.GetUserId()))
            return NotFound();
        if (q.Status is not ("DRAFT" or "REJECTED") || q.UsedInExams > 0)
            return this.Error(
                409,
                "Only unused draft or rejected questions can be deleted. Archive it instead.",
                ErrorCodes.InUse
            );
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM questions WHERE id = @id", new { id });
        return NoContent();
    }

    [HttpGet("questions/{id:int}/versions")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Versions(int id)
    {
        var q = await LoadAsync(id);
        if (q is null || !await access.IsCourseLecturerAsync(q.CourseId, User.GetUserId()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync(
            """
            SELECT v.version, v.content->>'text' AS text, v.created_at, u.full_name AS created_by
            FROM question_versions v JOIN users u ON u.id = v.created_by WHERE v.question_id = @id ORDER BY v.version DESC
            """,
            new { id }
        );
        return Ok(
            rows.Select(r => new
            {
                version = (int)r.version, text = (string?)r.text, createdAt = (DateTime)r.created_at,
                createdBy = (string)r.created_by,
            })
        );
    }

    /// <summary>AI drafts questions from the topic's materials. All are DRAFT; invalid AI items are dropped and counted.</summary>
    [HttpPost("courses/{courseId:int}/questions/ai-generate")]
    [Authorize(Roles = Roles.Lecturer)]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> AiGenerate(int courseId, AiQuestionsInput input)
    {
        var me = User.GetUserId();
        if (!await access.IsCourseLecturerAsync(courseId, me))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(input.TopicId) != courseId)
            return this.Error(400, "Choose a topic of this course.");
        var answer = await AskAiAsync(input, me, User.GetRole());

        var created = new List<int>();
        var rejected = 0;
        foreach (var item in AiJson.Parse(answer)?["questions"] as JsonArray ?? [])
        {
            var candidate = FromAi(item, input);
            if (
                candidate is null
                || Validate(candidate) is not null
                || (input.Type is not null && candidate.Type != input.Type)
            )
            {
                rejected++;
                continue;
            }
            if (created.Count >= input.Count)
                break;
            created.Add(await InsertAsync(courseId, candidate, me, "AI"));
        }
        var dtos = new List<object>();
        foreach (var id in created)
            dtos.Add((await DtoAsync(id))!);
        return StatusCode(201, new { questions = dtos, rejected });
    }

    // ---------- helpers ----------

    private static QuestionInput? FromAi(JsonNode? q, AiQuestionsInput input)
    {
        var type = AiJson.Str(q, "type", 20)?.ToUpperInvariant();
        var text = AiJson.Str(q, "text", 4000);
        if (type is null || text is null || type is "STRUCTURED" or "ESSAY")
            return null;
        var options = (q!["options"] as JsonArray)
            ?.Select(o => new OptionInput(
                AiJson.Str(o, "text", 500) ?? "",
                o?["isCorrect"]?.GetValueKind() == JsonValueKind.True
            ))
            .ToArray();
        var accepted = (q["acceptedAnswers"] as JsonArray)
            ?.Select(a => a?.ToString() ?? "")
            .Where(a => a.Length > 0)
            .Take(5)
            .ToArray();
        var marks = decimal.TryParse(q["marks"]?.ToString(), out var m) ? Math.Clamp(m, 0.5m, 100m) : 1m;
        return new QuestionInput(
            input.TopicId,
            type,
            input.Difficulty,
            marks,
            input.Language,
            text,
            AiJson.Str(q, "explanation", 2000),
            type == "MCQ" ? options : null,
            type == "TRUE_FALSE" ? AiJson.Str(q, "correctAnswer", 5)?.ToUpperInvariant() : null,
            type == "FILL_BLANK" ? accepted ?? (AiJson.Str(q, "correctAnswer", 100) is { } c ? [c] : null) : null,
            AiJson.Str(q, "modelAnswer", 4000)
        );
    }

    private static string? Validate(QuestionInput i) =>
        AssessmentRules.ValidateQuestion(
            i.Type,
            i.Options?.Select(o => (o.Text, o.IsCorrect)).ToList(),
            i.CorrectAnswer,
            i.AcceptedAnswers
        );

    private static object Params(int id, QuestionInput i) =>
        new
        {
            id,
            i.TopicId,
            i.Type,
            i.Difficulty,
            i.Marks,
            i.Language,
            Text = i.Text.Trim(),
            Explanation = TextInput.Clean(i.Explanation),
            ModelAnswer = TextInput.Clean(i.ModelAnswer),
            correct = i.Type == "TRUE_FALSE" ? i.CorrectAnswer : null,
            accepted = i.Type == "FILL_BLANK"
                ? JsonSerializer.Serialize(
                    i.AcceptedAnswers!.Where(a => !string.IsNullOrWhiteSpace(a)).Select(a => a.Trim())
                )
                : null,
        };

    private async Task<int> InsertAsync(int courseId, QuestionInput input, int me, string source)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var id = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO questions (course_id, topic_id, question_type, difficulty, marks, language, question_text, correct_answer, accepted_answers,
                                   model_answer, explanation, status, source, created_by)
            VALUES (@courseId, @TopicId, @Type, @Difficulty, @Marks, @Language, @Text, @correct, @accepted::jsonb, @ModelAnswer, @Explanation, 'DRAFT', @source, @me)
            RETURNING id
            """,
            new
            {
                courseId,
                input.TopicId,
                input.Type,
                input.Difficulty,
                input.Marks,
                input.Language,
                Text = input.Text.Trim(),
                source,
                me,
                Explanation = TextInput.Clean(input.Explanation),
                ModelAnswer = TextInput.Clean(input.ModelAnswer),
                correct = input.Type == "TRUE_FALSE" ? input.CorrectAnswer : null,
                accepted = input.Type == "FILL_BLANK"
                    ? JsonSerializer.Serialize(
                        input.AcceptedAnswers!.Where(a => !string.IsNullOrWhiteSpace(a)).Select(a => a.Trim())
                    )
                    : null,
            },
            tx
        );
        await InsertOptionsAsync(conn, tx, id, input);
        await tx.CommitAsync();
        return id;
    }

    private static async Task InsertOptionsAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int id, QuestionInput input
    )
    {
        if (input.Type != "MCQ" || input.Options is null)
            return;
        var n = 0;
        foreach (var o in input.Options)
            await conn.ExecuteAsync(
                "INSERT INTO question_options (question_id, option_text, is_correct, order_no) VALUES (@id, @t, @c, @n)",
                new
                {
                    id,
                    t = o.Text.Trim(),
                    c = o.IsCorrect,
                    n = ++n,
                },
                tx
            );
    }

    private async Task<QuestionRow?> LoadAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<QuestionRow>(QuestionSelect + " WHERE q.id = @id", new { id });
    }

    private async Task<object?> DtoAsync(int id)
    {
        var q = await LoadAsync(id);
        if (q is null)
            return null;
        await using var conn = await db.OpenConnectionAsync();
        return ToDto(q, await OptionsAsync(conn, [id]));
    }

    private static async Task<ILookup<int, OptionRow>> OptionsAsync(NpgsqlConnection conn, int[] ids) =>
        (
            await conn.QueryAsync<OptionRow>(
                "SELECT id, question_id, option_text, is_correct, order_no FROM question_options WHERE question_id = ANY(@ids) ORDER BY order_no",
                new { ids }
            )
        ).ToLookup(o => o.QuestionId);

    private static async Task<bool> InScheduledExamAsync(NpgsqlConnection conn, int id) =>
        await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM exam_questions eq JOIN exams e ON e.id = eq.exam_id WHERE eq.question_id = @id AND e.status = 'SCHEDULED')",
            new { id }
        );

    private static async Task<bool> LockedAsync(NpgsqlConnection conn, int id) =>
        await InScheduledExamAsync(conn, id)
        || await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM attempt_answers WHERE question_id = @id)",
            new { id }
        );

    /// <summary>The lecturer's view of a question (includes answers; never sent to students).</summary>
    public static QuestionDto ToDto(QuestionRow q, ILookup<int, OptionRow> options) =>
        new(
            q.Id,
            q.CourseId,
            q.TopicId,
            q.TopicName,
            q.QuestionType,
            q.Difficulty,
            q.Marks,
            q.Language,
            q.QuestionText,
            q.Explanation,
            q.QuestionType == "MCQ"
                ? options[q.Id].Select(o => new QuestionOptionDto(o.Id, o.OptionText, o.IsCorrect, o.OrderNo)).ToList()
                : null,
            q.CorrectAnswer,
            q.QuestionType == "FILL_BLANK" ? AssessmentRules.ParseList(q.AcceptedAnswers) : null,
            q.ModelAnswer,
            q.Status,
            q.Source,
            q.Version,
            q.UsedInExams,
            new PersonRef(q.CreatedById, q.CreatedByName),
            q.CreatedAt,
            q.UpdatedAt,
            q.RejectReason
        );


    /// <summary>Tells the AI the exact JSON shape we want back.</summary>
    private const string DraftRules =
        "You write exam questions for Sri Lankan school students. Use only facts from the reference text. "
        + "Reply with JSON only: {\"questions\":[{\"type\":\"MCQ|TRUE_FALSE|FILL_BLANK|SHORT_ANSWER\",\"text\":\"...\","
        + "\"options\":[{\"text\":\"...\",\"isCorrect\":true}],"
        + "\"correctAnswer\":\"TRUE|FALSE\",\"acceptedAnswers\":[\"...\"],\"modelAnswer\":\"...\",\"explanation\":\"...\",\"marks\":1}]}. "
        + "MCQ: 4 options, exactly one correct. ";

    /// <summary>Sends the topic's text and the wishes of the lecturer to the AI. Returns the raw answer.</summary>
    private async Task<string> AskAiAsync(AiQuestionsInput input, int me, string role)
    {
        var (text, _) = await search.TextForAsync(null, input.TopicId, 8000);
        await using var conn = await db.OpenConnectionAsync();
        var topic = await conn.ExecuteScalarAsync<string>(
            "SELECT name FROM course_topics WHERE id = @TopicId",
            new { input.TopicId }
        );
        var difficulty = input.Difficulty.ToLowerInvariant();
        var type = (input.Type ?? "mixed").Replace('_', ' ').ToLowerInvariant();
        var focus = string.IsNullOrWhiteSpace(input.Focus) ? "" : $" Focus on: {input.Focus.Trim()}";
        var request = new AiRequest(
            AiFeature.QuestionDraft,
            DraftRules + AiPrompts.Language(input.Language),
            $"Write {input.Count} {difficulty} {type} questions about \"{topic}\".{focus}",
            text.Length > 0 ? text : null,
            JsonOutput: true,
            MaxOutputTokens: 3000
        );
        return (await ai.RunAsync(me, role, request)).Text;
    }
}

public sealed record QuestionOptionDto(int Id, string Text, bool IsCorrect, int OrderNo);

public sealed record QuestionDto(
    int Id, int CourseId, int TopicId, string TopicName, string Type, string Difficulty, decimal Marks,
    string Language, string Text, string? Explanation, IReadOnlyList<QuestionOptionDto>? Options,
    string? CorrectAnswer, IReadOnlyList<string>? AcceptedAnswers, string? ModelAnswer, string Status,
    string Source, int Version, int UsedInExams, PersonRef CreatedBy, DateTime CreatedAt,
    DateTime UpdatedAt, string? RejectReason
);
