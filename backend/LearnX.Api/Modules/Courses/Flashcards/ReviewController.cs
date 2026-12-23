namespace LearnX.Api.Modules.Courses;

/// <summary>Learn with flashcards: which cards are due, and how well the student knew a card.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.StudentOrLecturer)]
public sealed class ReviewController(
    FlashcardStore flashcardStore, FlashcardAccess flashcardAccess, NpgsqlDataSource db,
    ReviewStore reviewStore
) : ControllerBase
{
    /// <summary>Spaced review (Leitner boxes 0, 1, 3, 7, 14 days). 10 cards a day earns XP once.</summary>
    [HttpPost("flashcard-sets/{id:int}/review")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Review(int id, ReviewInput input)
    {
        var me = User.GetUserId();
        var set = await flashcardStore.LoadSetAsync(id, me);
        if (set is null || !await flashcardAccess.CanSeeAsync(set, User))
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
        await ReviewStore.SaveReviewAsync(conn, me, input, newBox, due);
        await reviewStore.GiveDailyXpAsync(conn, me, set.CourseId);
        return Ok(new { nextDueAt = due });
    }

    /// <summary>The cards that the student should review today.</summary>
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
            WHERE f.status = 'PUBLISHED' AND (f.owner_id = @me OR (f.visibility = 'SHARED' AND can_open_topic(@me, f.topic_id)))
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
}
