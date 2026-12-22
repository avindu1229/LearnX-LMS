namespace LearnX.Api.Modules.Courses;

/// <summary>Reads flashcard sets and cards.</summary>
public sealed class FlashcardStore(NpgsqlDataSource db)
{
    /// <summary>The first part of every flashcard set query.</summary>
    public const string SetSelect = """
        SELECT f.id, f.course_id, f.topic_id, t.name AS topic_name, f.title, f.language, f.source, f.visibility,
            f.status, f.created_at, f.owner_id, u.full_name AS owner_name,
            (SELECT count(*)::int FROM flashcards c WHERE c.set_id = f.id) AS card_count,
            (SELECT count(*)::int FROM flashcards c LEFT JOIN flashcard_reviews r ON r.flashcard_id = c.id
            AND r.student_id = @me
                 WHERE c.set_id = f.id AND (r.next_due_at IS NULL OR r.next_due_at <= now())) AS due_count
        FROM flashcard_sets f JOIN course_topics t ON t.id = f.topic_id JOIN users u ON u.id = f.owner_id
        """;

    /// <summary>One set, or null.</summary>
    public async Task<FlashcardSetRow?> LoadSetAsync(int id, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<FlashcardSetRow>(SetSelect + " WHERE f.id = @id", new { id, me });
    }

    /// <summary>One set with all its cards.</summary>
    public async Task<object> LoadDetailAsync(int id, int me)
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

    /// <summary>The version that goes to the browser.</summary>
    public static FlashcardSetDto ToDto(FlashcardSetRow r, int me) =>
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
}
