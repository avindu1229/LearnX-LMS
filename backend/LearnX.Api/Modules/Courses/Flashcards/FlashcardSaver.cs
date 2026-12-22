namespace LearnX.Api.Modules.Courses;

/// <summary>Saves a new flashcard set with its cards.</summary>
public sealed class FlashcardSaver(NpgsqlDataSource db)
{
    /// <summary>Saves a new set and its cards together.</summary>
    public async Task<int> SaveNewAsync(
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
            INSERT INTO flashcard_sets (course_id, topic_id, owner_id, title, language, source, visibility,
                status)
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
}
