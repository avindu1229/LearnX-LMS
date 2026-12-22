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

public sealed record PracticeInput(
    [Range(1, int.MaxValue)] int CourseId,
    [Range(1, int.MaxValue)] int TopicId,
    [Required, RegularExpression("^(MCQ|TRUE_FALSE|FILL_BLANK|SHORT_ANSWER)$")] string QuestionType,
    [Required, RegularExpression("^(EASY|MEDIUM|HARD)$")] string Difficulty,
    [Range(1, 10)] int Count,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language
);

public sealed record PracticeAnswer(int QuestionId, int? OptionId, [StringLength(1000)] string? Text);

public sealed record PracticeCheckInput([Required] PracticeAnswer[] Answers);

public sealed class PracticeSetRow
{
    public int Id { get; init; }
    public int StudentId { get; init; }
    public int CourseId { get; init; }
    public int TopicId { get; init; }
    public string TopicName { get; init; } = "";
    public string QuestionType { get; init; } = "";
    public string Difficulty { get; init; } = "";
    public string Language { get; init; } = "";
    public int Total { get; init; }
    public decimal? Score { get; init; }
    public DateTime? CheckedAt { get; init; }
    public DateTime CreatedAt { get; init; }
}

public sealed class PracticeQuestionRow
{
    public int Id { get; init; }
    public string QuestionType { get; init; } = "";
    public string QuestionText { get; init; } = "";
    public string? Options { get; init; }
    public string? CorrectAnswer { get; init; }
    public string? AcceptedAnswers { get; init; }
    public string? Explanation { get; init; }
    public string? StudentAnswer { get; init; }
    public bool? IsCorrect { get; init; }
}

/// <summary>
/// Module 2: AI practice questions (API_CONTRACT.md §7.6). The AI writes questions from the topic's materials;
/// the SERVER keeps the answers and marks them with fixed rules. Answers are never sent before checking.
/// </summary>
[ApiController]
[Route("api/ai/practice")]
[Authorize(Roles = Roles.Student)]
public sealed class PracticeController(
    NpgsqlDataSource db, IAiService ai, CourseAccess access, CourseSearch search,
    IEngagementService engagement
) : ControllerBase
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    [HttpPost]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> Create(PracticeInput input)
    {
        var me = User.GetUserId();
        if (!await access.IsEnrolledAsync(input.CourseId, me))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(input.TopicId) != input.CourseId)
            return this.Error(400, "Choose a topic of this course.");

        var questions = await AskAiForQuestionsAsync(input, me, User.GetRole());
        var setId = await SaveSetAsync(input, questions, me);
        return StatusCode(201, await LoadAsync(setId, me));
    }

    [HttpGet]
    public async Task<PagedResult<object>> List([FromQuery] int? courseId, [FromQuery] PageQuery paging)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>(
            "SELECT count(*)::int FROM practice_sets WHERE student_id = @me AND (@courseId::int IS NULL OR course_id = @courseId)",
            new { me, courseId }
        );
        var rows = await conn.QueryAsync<PracticeSetRow>(
            SetSelect
                + " WHERE s.student_id = @me AND (@courseId::int IS NULL OR s.course_id = @courseId) ORDER BY s.created_at DESC LIMIT @Limit OFFSET @Offset",
            new { me, courseId, paging.Limit, paging.Offset }
        );
        return paging.ToResult(rows.Select(r => (object)ToDto(r, [])).ToList(), total);
    }

    [HttpGet("{setId:int}")]
    public async Task<IActionResult> Get(int setId)
    {
        var set = await LoadAsync(setId, User.GetUserId());
        return set is null ? NotFound() : Ok(set);
    }

    /// <summary>Marks the answers once. MCQ/TF exact, FILL_BLANK flexible match, SHORT_ANSWER self-rated with the model answer.</summary>
    [HttpPost("{setId:int}/check")]
    public async Task<IActionResult> Check(int setId, PracticeCheckInput input)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var set = await conn.QuerySingleOrDefaultAsync<PracticeSetRow>(
            SetSelect + " WHERE s.id = @setId AND s.student_id = @me",
            new { setId, me }
        );
        if (set is null)
            return NotFound();
        if (set.CheckedAt is not null)
            return this.Error(409, "This practice set was already checked.", ErrorCodes.InvalidState);
        var questions = (
            await conn.QueryAsync<PracticeQuestionRow>(
                "SELECT * FROM practice_questions WHERE set_id = @setId ORDER BY order_no",
                new { setId }
            )
        ).AsList();

        var answers = input.Answers.GroupBy(a => a.QuestionId).ToDictionary(g => g.Key, g => g.First());
        var results = new List<object>();
        var correct = 0;
        await using var tx = await conn.BeginTransactionAsync();
        foreach (var q in questions)
        {
            var isCorrect = await MarkQuestionAsync(conn, tx, q, answers.GetValueOrDefault(q.Id));
            if (isCorrect == true)
                correct++;
            results.Add(
                new { questionId = q.Id, isCorrect, correctAnswer = q.CorrectAnswer, explanation = q.Explanation }
            );
        }
        await conn.ExecuteAsync(
            "UPDATE practice_sets SET score = @correct, checked_at = now() WHERE id = @setId",
            new { correct, setId },
            tx
        );
        await tx.CommitAsync();
        await engagement.RecordActivityAsync(
            me, LearningActivity.PracticeCompleted, "PRACTICE_SET", setId, set.CourseId
        );
        return Ok(new { score = correct, total = questions.Count, results });
    }

    private const string SetSelect = """
        SELECT s.id, s.student_id, s.course_id, s.topic_id, t.name AS topic_name, s.question_type, s.difficulty, s.language,
               s.total, s.score, s.checked_at, s.created_at
        FROM practice_sets s JOIN course_topics t ON t.id = s.topic_id
        """;

    private async Task<object?> LoadAsync(int setId, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        var set = await conn.QuerySingleOrDefaultAsync<PracticeSetRow>(
            SetSelect + " WHERE s.id = @setId AND s.student_id = @me",
            new { setId, me }
        );
        if (set is null)
            return null;
        var questions = await conn.QueryAsync<PracticeQuestionRow>(
            "SELECT * FROM practice_questions WHERE set_id = @setId ORDER BY order_no",
            new { setId }
        );
        return ToDto(set, questions.ToList());
    }

    /// <summary>Correct answers and explanations are only included after the set was checked.</summary>
    private static object ToDto(PracticeSetRow s, List<PracticeQuestionRow> questions) =>
        new
        {
            s.Id,
            s.CourseId,
            s.TopicId,
            s.TopicName,
            s.QuestionType,
            s.Difficulty,
            s.Language,
            s.Total,
            s.CreatedAt,
            @checked = s.CheckedAt is not null,
            score = s.Score,
            questions = questions.Select(q => new
            {
                id = q.Id,
                type = q.QuestionType,
                text = q.QuestionText,
                options = q.Options is null ? (JsonElement?)null : JsonSerializer.Deserialize<JsonElement>(q.Options),
                studentAnswer = s.CheckedAt is null ? null : q.StudentAnswer,
                isCorrect = s.CheckedAt is null ? null : q.IsCorrect,
                correctAnswer = s.CheckedAt is null ? null : q.CorrectAnswer,
                explanation = s.CheckedAt is null ? null : q.Explanation,
            }),
        };

    /// <summary>The AI writes the questions from the topic's text. Questions with a wrong shape are dropped.</summary>
    private async Task<List<ValidQuestion>> AskAiForQuestionsAsync(PracticeInput input, int me, string role)
    {
        var (text, _) = await search.TextForAsync(null, input.TopicId, 8000);
        await using var conn = await db.OpenConnectionAsync();
        var topicName = await conn.ExecuteScalarAsync<string>(
            "SELECT name FROM course_topics WHERE id = @TopicId",
            new { input.TopicId }
        );
        var difficulty = input.Difficulty.ToLowerInvariant();
        var type = input.QuestionType.Replace('_', ' ').ToLowerInvariant();
        var request = new AiRequest(
            AiFeature.Practice,
            AiPrompts.Practice(input.Language),
            $"Write {input.Count} {difficulty} {type} questions about \"{topicName}\".",
            text.Length > 0 ? text : null,
            JsonOutput: true,
            MaxOutputTokens: 2500
        );
        var result = await ai.RunAsync(me, role, request);
        var questions = PracticeRules.Validate(AiJson.Parse(result.Text), input.QuestionType, input.Count);
        if (questions.Count == 0)
            throw new AiUnavailableException("The AI did not return usable questions. Please try again.");
        return questions;
    }

    /// <summary>Saves the set and its questions in one transaction. Returns the new set id.</summary>
    private async Task<int> SaveSetAsync(PracticeInput input, List<ValidQuestion> questions, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var setId = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO practice_sets (student_id, course_id, topic_id, question_type, difficulty, language, total)
            VALUES (@me, @CourseId, @TopicId, @QuestionType, @Difficulty, @Language, @total) RETURNING id
            """,
            new
            {
                me, input.CourseId, input.TopicId, input.QuestionType, input.Difficulty, input.Language,
                total = questions.Count,
            },
            tx
        );
        var orderNo = 0;
        foreach (var q in questions)
            await SaveQuestionAsync(conn, tx, setId, ++orderNo, q);
        await tx.CommitAsync();
        return setId;
    }

    /// <summary>Saves one question. Options and accepted answers are stored as JSON.</summary>
    private static Task SaveQuestionAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int setId, int orderNo, ValidQuestion q
    )
    {
        var options = q.Options?.Select(o => new { id = o.Id, text = o.Text });
        return conn.ExecuteAsync(
            """
            INSERT INTO practice_questions
                   (set_id, order_no, question_type, question_text, options, correct_answer, accepted_answers, explanation)
            VALUES (@setId, @orderNo, @Type, @Text, @options::jsonb, @CorrectAnswer, @accepted::jsonb, @Explanation)
            """,
            new
            {
                setId, orderNo, q.Type, q.Text, q.CorrectAnswer, q.Explanation,
                options = options is null ? null : JsonSerializer.Serialize(options, Json),
                accepted = q.Accepted is null ? null : JsonSerializer.Serialize(q.Accepted, Json),
            },
            tx
        );
    }

    /// <summary>Marks one answer with fixed rules (no AI), saves it, and says if it was right.</summary>
    private static async Task<bool?> MarkQuestionAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, PracticeQuestionRow q, PracticeAnswer? answer
    )
    {
        var accepted = q.AcceptedAnswers is null ? null : JsonSerializer.Deserialize<List<string>>(q.AcceptedAnswers);
        var optionId = answer?.OptionId?.ToString();
        var isCorrect = PracticeRules.Mark(q.QuestionType, q.CorrectAnswer ?? "", accepted, optionId, answer?.Text);
        var studentAnswer = optionId ?? answer?.Text;
        if (studentAnswer is { Length: > 1000 })
            studentAnswer = studentAnswer[..1000];
        await conn.ExecuteAsync(
            "UPDATE practice_questions SET student_answer = @studentAnswer, is_correct = @isCorrect WHERE id = @Id",
            new { studentAnswer, isCorrect, q.Id },
            tx
        );
        return isCorrect;
    }
}
