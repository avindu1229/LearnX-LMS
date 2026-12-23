namespace LearnX.Api.Modules.Courses;

/// <summary>Change the title and the cards of a set.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.StudentOrLecturer)]
public sealed class EditFlashcardsController(FlashcardStore flashcardStore, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>Saves changes to a set and its cards.</summary>
    [HttpPut("flashcard-sets/{id:int}")]
    public async Task<IActionResult> Update(int id, UpdateFlashcardsInput input)
    {
        var me = User.GetUserId();
        var set = await flashcardStore.LoadSetAsync(id, me);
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
        return Ok(await flashcardStore.LoadDetailAsync(id, me));
    }

    /// <summary>Updates the cards that still exist, adds the new ones and deletes the ones that were removed.</summary>
    private static async Task ReplaceCardsAsync(
        NpgsqlConnection conn,
        NpgsqlTransaction tx,
        int setId,
        CardInput[] cards
    )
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
            await conn.ExecuteAsync(
                sql,
                new { setId, c.Id, c.Front, c.Back, orderNo },
                tx
            );
        }
    }
}
