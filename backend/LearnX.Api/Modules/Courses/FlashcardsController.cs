using System.ComponentModel.DataAnnotations;
using System.Text.Json.Nodes;
using Dapper;
using LearnX.Api.Common.Ai;
using LearnX.Api.Common.Engagement;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Npgsql;

namespace LearnX.Api.Modules.Courses;

public sealed record CardInput(
    int? Id,
    [Required, StringLength(300, MinimumLength = 1)] string Front,
    [Required, StringLength(1000, MinimumLength = 1)] string Back
);

public sealed record GenerateFlashcardsInput(
    [Range(1, int.MaxValue)] int CourseId,
    [Range(1, int.MaxValue)] int TopicId,
    int? MaterialId,
    [Range(5, 20)] int Count,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [StringLength(150)] string? Title
);

public sealed record CreateFlashcardsInput(
    [Range(1, int.MaxValue)] int CourseId,
    [Range(1, int.MaxValue)] int TopicId,
    [Required, StringLength(150, MinimumLength = 2)] string Title,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [Required, MinLength(1), MaxLength(50)] CardInput[] Cards
);

public sealed record UpdateFlashcardsInput(
    [Required, StringLength(150, MinimumLength = 2)] string Title,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [Required, MinLength(1), MaxLength(50)] CardInput[] Cards
);

public sealed record ReviewInput(
    [Range(1, int.MaxValue)] int CardId,
    [Required, RegularExpression("^(AGAIN|HARD|GOOD|EASY)$")] string Rating
);

public sealed class FlashcardSetRow
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public int TopicId { get; init; }
    public string TopicName { get; init; } = "";
    public string Title { get; init; } = "";
    public string Language { get; init; } = "";
    public string Source { get; init; } = "";
    public string Visibility { get; init; } = "";
    public string Status { get; init; } = "";
    public int CardCount { get; init; }
    public int OwnerId { get; init; }
    public string OwnerName { get; init; } = "";
    public int DueCount { get; init; }
    public DateTime CreatedAt { get; init; }
}

public sealed class FlashcardDto
{
    public int Id { get; init; }
    public string Front { get; init; } = "";
    public string Back { get; init; } = "";
    public int OrderNo { get; init; }
    public DateTime? NextDueAt { get; init; }
}

/// <summary>
/// Module 2: flashcards (API_CONTRACT.md §7.6). Students make PRIVATE sets for themselves. A lecturer's sets are SHARED and start
/// as DRAFT: AI content is only seen by students after the lecturer reviews and publishes it.
/// </summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.StudentOrLecturer)]
public sealed class FlashcardsController(
    NpgsqlDataSource db, IAiService ai, CourseAccess access, CourseSearch search,
    INotificationService notifications, IEngagementService engagement
) : ControllerBase
{
    private const string SetSelect = """
        SELECT f.id, f.course_id, f.topic_id, t.name AS topic_name, f.title, f.language, f.source, f.visibility, f.status, f.created_at,
               f.owner_id, u.full_name AS owner_name,
               (SELECT count(*)::int FROM flashcards c WHERE c.set_id = f.id) AS card_count,
               (SELECT count(*)::int FROM flashcards c LEFT JOIN flashcard_reviews r ON r.flashcard_id = c.id AND r.student_id = @me
                 WHERE c.set_id = f.id AND (r.next_due_at IS NULL OR r.next_due_at <= now())) AS due_count
        FROM flashcard_sets f JOIN course_topics t ON t.id = f.topic_id JOIN users u ON u.id = f.owner_id
        """;

    [HttpGet("courses/{courseId:int}/flashcard-sets")]
    public async Task<IActionResult> List(int courseId, [FromQuery] int? topicId)
    {
        var me = User.GetUserId();
        if (!await access.CanViewCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        var lecturer = User.IsInRole(Roles.Lecturer);
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<FlashcardSetRow>(
            SetSelect
                + """
                 WHERE f.course_id = @courseId AND (@topicId::int IS NULL OR f.topic_id = @topicId) AND f.status <> 'ARCHIVED'
                   AND (f.owner_id = @me OR (f.visibility = 'SHARED' AND (@lecturer OR f.status = 'PUBLISHED')))
                 ORDER BY f.created_at DESC
                """,
            new { courseId, topicId, me, lecturer }
        );
        return Ok(rows.Select(r => ToDto(r, me)));
    }

    [HttpPost("flashcard-sets/generate")]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> Generate(GenerateFlashcardsInput input)
    {
        var me = User.GetUserId();
        var (ok, error) = await CanCreateAsync(input.CourseId, input.TopicId, me);
        if (!ok)
            return error!;
        if (input.MaterialId is int materialId && !await IsPublishedMaterialAsync(materialId, input.TopicId))
            return this.Error(400, "Choose a published material of this topic.");

        await using var conn = await db.OpenConnectionAsync();
        var topicName = await conn.ExecuteScalarAsync<string>(
            "SELECT name FROM course_topics WHERE id = @TopicId",
            new { input.TopicId }
        );
        var cards = await AskAiForCardsAsync(input, topicName, me, User.GetRole());
        var title = input.Title ?? $"{topicName}: AI flashcards";
        var id = await SaveNewAsync(
            input.CourseId, input.TopicId, me, User.IsInRole(Roles.Student), title, input.Language, "AI", cards
        );
        return StatusCode(201, await LoadDetailAsync(id, me));
    }

    [HttpPost("flashcard-sets")]
    public async Task<IActionResult> Create(CreateFlashcardsInput input)
    {
        var me = User.GetUserId();
        var (ok, error) = await CanCreateAsync(input.CourseId, input.TopicId, me);
        if (!ok)
            return error!;
        var id = await SaveNewAsync(
            input.CourseId, input.TopicId, me, User.IsInRole(Roles.Student), input.Title.Trim(),
            input.Language, "MANUAL", input.Cards
        );
        return StatusCode(201, await LoadDetailAsync(id, me));
    }

    [HttpGet("flashcard-sets/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var me = User.GetUserId();
        var set = await LoadSetAsync(id, me);
        if (set is null || !await CanSeeAsync(set, me))
            return NotFound();
        return Ok(await LoadDetailAsync(id, me));
    }

    [HttpPut("flashcard-sets/{id:int}")]
    public async Task<IActionResult> Update(int id, UpdateFlashcardsInput input)
    {
        var me = User.GetUserId();
        var set = await LoadSetAsync(id, me);
        if (set is null || set.OwnerId != me)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            "UPDATE flashcard_sets SET title = @Title, language = @Language, updated_at = now() WHERE id = @id",
            new { id, Title = input.Title.Trim(), input.Language },
            tx
        );
        await ReplaceCardsAsync(conn, tx, id, input.Cards);
        await tx.CommitAsync();
        return Ok(await LoadDetailAsync(id, me));
    }

    /// <summary>A lecturer publishes a reviewed SHARED set: students can now see it and are notified.</summary>
    [HttpPost("flashcard-sets/{id:int}/publish")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Publish(int id)
    {
        var me = User.GetUserId();
        var set = await LoadSetAsync(id, me);
        if (
            set is null
            || set.OwnerId != me
            || set.Visibility != "SHARED"
            || !await access.IsCourseLecturerAsync(set.CourseId, me)
        )
            return NotFound();
        await using (var conn = await db.OpenConnectionAsync())
            await conn.ExecuteAsync(
                "UPDATE flashcard_sets SET status = 'PUBLISHED', updated_at = now() WHERE id = @id",
                new { id }
            );
        if (set.Status != "PUBLISHED")
            await notifications.NotifyCourseStudentsAsync(
                set.CourseId,
                new NotificationRequest(
                    "MATERIAL", "New flashcards", $"New flashcards: {set.Title}",
                    $"/flashcards?set={id}", "MATERIAL", id
                )
            );
        return Ok(ToDto((await LoadSetAsync(id, me))!, me));
    }

    [HttpPost("flashcard-sets/{id:int}/archive")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Archive(int id)
    {
        var me = User.GetUserId();
        var set = await LoadSetAsync(id, me);
        if (set is null || set.OwnerId != me)
            return NotFound();
        await using (var conn = await db.OpenConnectionAsync())
            await conn.ExecuteAsync(
                "UPDATE flashcard_sets SET status = 'ARCHIVED', updated_at = now() WHERE id = @id",
                new { id }
            );
        return Ok(ToDto((await LoadSetAsync(id, me))!, me));
    }

    [HttpDelete("flashcard-sets/{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        var n = await conn.ExecuteAsync(
            "DELETE FROM flashcard_sets WHERE id = @id AND owner_id = @me",
            new { id, me = User.GetUserId() }
        );
        return n == 0 ? NotFound() : NoContent();
    }

    /// <summary>Spaced review (Leitner boxes 0, 1, 3, 7, 14 days). 10 cards a day earns XP once.</summary>
    [HttpPost("flashcard-sets/{id:int}/review")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Review(int id, ReviewInput input)
    {
        var me = User.GetUserId();
        var set = await LoadSetAsync(id, me);
        if (set is null || !await CanSeeAsync(set, me))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        if (
            !await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS (SELECT 1 FROM flashcards WHERE id = @CardId AND set_id = @id)",
                new { input.CardId, id }
            )
        )
            return NotFound();
        var box = await conn.ExecuteScalarAsync<int?>(
            "SELECT box FROM flashcard_reviews WHERE student_id = @me AND flashcard_id = @CardId",
            new { me, input.CardId }
        ) ?? 0;
        var (newBox, due) = Leitner.Next(box, input.Rating, DateTime.UtcNow);
        await SaveReviewAsync(conn, me, input, newBox, due);
        await GiveDailyXpAsync(conn, me, set.CourseId);
        return Ok(new { nextDueAt = due });
    }

    [HttpGet("me/flashcards/due")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Due([FromQuery] int? courseId)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync(
            """
            SELECT f.id AS set_id, f.title AS set_title, c.id, c.front, c.back, c.order_no, r.next_due_at
            FROM flashcard_sets f
            JOIN flashcards c ON c.set_id = f.id
            JOIN enrollments e ON e.course_id = f.course_id AND e.student_id = @me AND e.status = 'ACTIVE'
            LEFT JOIN flashcard_reviews r ON r.flashcard_id = c.id AND r.student_id = @me
            WHERE f.status = 'PUBLISHED' AND (f.owner_id = @me OR f.visibility = 'SHARED')
              AND (@courseId::int IS NULL OR f.course_id = @courseId)
              AND (r.next_due_at IS NULL OR r.next_due_at <= now())
            ORDER BY r.next_due_at NULLS LAST, f.id, c.order_no LIMIT 30
            """,
            new { me, courseId }
        );
        return Ok(
            rows.Select(r => new
            {
                setId = (int)r.set_id,
                setTitle = (string)r.set_title,
                card = new
                {
                    id = (int)r.id, front = (string)r.front, back = (string)r.back,
                    orderNo = (int)r.order_no, nextDueAt = (DateTime?)r.next_due_at,
                },
            })
        );
    }

    // ---------- helpers ----------

    private async Task<(bool, IActionResult?)> CanCreateAsync(int courseId, int topicId, int me)
    {
        var allowed = User.IsInRole(Roles.Student)
            ? await access.IsEnrolledAsync(courseId, me)
            : await access.IsCourseLecturerAsync(courseId, me);
        if (!allowed)
            return (false, NotFound());
        if (await access.GetCourseIdForTopicAsync(topicId) != courseId)
            return (false, this.Error(400, "Choose a topic of this course."));
        return (true, null);
    }

    private async Task<int> SaveNewAsync(
        int courseId,
        int topicId,
        int me,
        bool student,
        string title,
        string language,
        string source,
        CardInput[] cards
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        var id = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO flashcard_sets (course_id, topic_id, owner_id, title, language, source, visibility, status)
            VALUES (@courseId, @topicId, @me, @title, @language, @source, @visibility, @status) RETURNING id
            """,
            new
            {
                courseId,
                topicId,
                me,
                title,
                language,
                source,
                visibility = student ? "PRIVATE" : "SHARED",
                status = student ? "PUBLISHED" : "DRAFT",
            },
            tx
        );
        var n = 0;
        foreach (var c in cards)
            await conn.ExecuteAsync(
                "INSERT INTO flashcards (set_id, front, back, order_no) VALUES (@id, @Front, @Back, @n)",
                new
                {
                    id,
                    Front = c.Front.Trim(),
                    Back = c.Back.Trim(),
                    n = ++n,
                },
                tx
            );
        await tx.CommitAsync();
        return id;
    }

    private async Task<FlashcardSetRow?> LoadSetAsync(int id, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<FlashcardSetRow>(SetSelect + " WHERE f.id = @id", new { id, me });
    }

    /// <summary>The set owner; or anyone who can view the course when the set is SHARED (students only once PUBLISHED).</summary>
    private async Task<bool> CanSeeAsync(FlashcardSetRow set, int me)
    {
        if (set.OwnerId == me)
            return true;
        if (set.Visibility != "SHARED" || !await access.CanViewCourseAsync(set.CourseId, me, User.GetRole()))
            return false;
        return User.IsInRole(Roles.Lecturer) || set.Status == "PUBLISHED";
    }

    private async Task<object> LoadDetailAsync(int id, int me)
    {
        var set = (await LoadSetAsync(id, me))!;
        await using var conn = await db.OpenConnectionAsync();
        var cards = await conn.QueryAsync<FlashcardDto>(
            """
            SELECT c.id, c.front, c.back, c.order_no, r.next_due_at FROM flashcards c
            LEFT JOIN flashcard_reviews r ON r.flashcard_id = c.id AND r.student_id = @me
            WHERE c.set_id = @id ORDER BY c.order_no
            """,
            new { id, me }
        );
        var dto = ToDto(set, me);
        return new
        {
            dto.Id, dto.CourseId, dto.TopicId, dto.TopicName, dto.Title, dto.Language, dto.Source,
            dto.Visibility, dto.Status, dto.CardCount, dto.Owner, dto.IsMine, dto.DueCount,
            dto.CreatedAt, cards,
        };
    }

    private static FlashcardSetDto ToDto(FlashcardSetRow r, int me) =>
        new(
            r.Id,
            r.CourseId,
            r.TopicId,
            r.TopicName,
            r.Title,
            r.Language,
            r.Source,
            r.Visibility,
            r.Status,
            r.CardCount,
            new PersonRef(r.OwnerId, r.OwnerName),
            r.OwnerId == me,
            r.DueCount,
            r.CreatedAt
        );

    /// <summary>True when the material belongs to this topic and students can already see it.</summary>
    private async Task<bool> IsPublishedMaterialAsync(int materialId, int topicId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS (SELECT 1 FROM course_materials
                           WHERE id = @materialId AND topic_id = @topicId AND status = 'PUBLISHED')
            """,
            new { materialId, topicId }
        );
    }

    /// <summary>The AI writes the cards from the material or topic text. Cards with an empty side are dropped.</summary>
    private async Task<CardInput[]> AskAiForCardsAsync(
        GenerateFlashcardsInput input, string? topicName, int me, string role
    )
    {
        var topicId = input.MaterialId is null ? input.TopicId : (int?)null;
        var (text, _) = await search.TextForAsync(input.MaterialId, topicId, 8000);
        var request = new AiRequest(
            AiFeature.Flashcards,
            AiPrompts.Flashcards(input.Language),
            $"Make {input.Count} flashcards about \"{topicName}\".",
            text.Length > 0 ? text : null,
            JsonOutput: true,
            MaxOutputTokens: 2000
        );
        var result = await ai.RunAsync(me, role, request);
        var cards = (AiJson.Parse(result.Text)?["cards"] as JsonArray ?? [])
            .Select(c => (Front: AiJson.Str(c, "front", 300), Back: AiJson.Str(c, "back", 1000)))
            .Where(c => c.Front is not null && c.Back is not null)
            .Take(input.Count)
            .Select(c => new CardInput(null, c.Front!, c.Back!))
            .ToArray();
        if (cards.Length == 0)
            throw new AiUnavailableException("The AI did not return usable flashcards. Please try again.");
        return cards;
    }

    /// <summary>Remembers the new box and the next review date for this student and card.</summary>
    private static Task SaveReviewAsync(NpgsqlConnection conn, int me, ReviewInput input, int newBox, DateTime due) =>
        conn.ExecuteAsync(
            """
            INSERT INTO flashcard_reviews (student_id, flashcard_id, box, next_due_at, last_rating, review_count, last_reviewed_at)
            VALUES (@me, @CardId, @newBox, @due, @Rating, 1, now())
            ON CONFLICT (student_id, flashcard_id) DO UPDATE
               SET box = @newBox, next_due_at = @due, last_rating = @Rating,
                   review_count = flashcard_reviews.review_count + 1, last_reviewed_at = now()
            """,
            new { me, input.CardId, newBox, due, input.Rating }
        );

    /// <summary>10 reviewed cards in one day (Sri Lanka time) earn XP. The day number makes sure it counts once.</summary>
    private async Task GiveDailyXpAsync(NpgsqlConnection conn, int me, int courseId)
    {
        var today = await conn.ExecuteScalarAsync<int>(
            """
            SELECT count(*)::int FROM flashcard_reviews WHERE student_id = @me
              AND last_reviewed_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Colombo') AT TIME ZONE 'Asia/Colombo'
            """,
            new { me }
        );
        if (today < 10)
            return;
        var now = TimeZoneInfo.ConvertTimeBySystemTimeZoneId(DateTime.UtcNow, "Asia/Colombo");
        var day = int.Parse(now.ToString("yyyyMMdd"));
        await engagement.RecordActivityAsync(me, LearningActivity.FlashcardsReviewed, "FLASHCARD_DAY", day, courseId);
    }

    /// <summary>Updates the cards that still exist, adds the new ones and deletes the ones that were removed.</summary>
    private static async Task ReplaceCardsAsync(NpgsqlConnection conn, NpgsqlTransaction tx, int setId, CardInput[] cards)
    {
        var keep = cards.Where(c => c.Id is not null).Select(c => c.Id!.Value).ToArray();
        await conn.ExecuteAsync(
            "DELETE FROM flashcards WHERE set_id = @setId AND NOT (id = ANY(@keep))",
            new { setId, keep },
            tx
        );
        var orderNo = 0;
        foreach (var c in cards)
        {
            orderNo++;
            var sql = c.Id is null
                ? "INSERT INTO flashcards (set_id, front, back, order_no) VALUES (@setId, @Front, @Back, @orderNo)"
                : "UPDATE flashcards SET front = @Front, back = @Back, order_no = @orderNo WHERE id = @Id AND set_id = @setId";
            await conn.ExecuteAsync(sql, new { setId, c.Id, c.Front, c.Back, orderNo }, tx);
        }
    }
}

public sealed record FlashcardSetDto(
    int Id, int CourseId, int TopicId, string TopicName, string Title, string Language, string Source,
    string Visibility, string Status, int CardCount, PersonRef Owner, bool IsMine, int DueCount,
    DateTime CreatedAt
);
