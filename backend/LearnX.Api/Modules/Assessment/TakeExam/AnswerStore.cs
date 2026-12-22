namespace LearnX.Api.Modules.Assessment;

/// <summary>Reads and writes one saved answer.</summary>
public static class AnswerStore
{
    /// <summary>The answer that is saved now for one question.</summary>
    public static Task<SavedAnswer> LoadSavedAnswerAsync(NpgsqlConnection conn, int attemptId, int questionId) =>
        conn.QuerySingleAsync<SavedAnswer>(
            """
            SELECT q.question_type AS type, aa.selected_option_id AS option_id, aa.answer_text AS text,
                aa.flagged
            FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id
            WHERE aa.attempt_id = @attemptId AND aa.question_id = @questionId
            """,
            new { attemptId, questionId }
        );

    /// <summary>Writes the answer, and what the student did (saved, changed, flagged) for the integrity report.</summary>
    public static async Task<DateTime> StoreAnswerAsync(
        NpgsqlConnection conn, int attemptId, int questionId, SavedAnswer before, SavedAnswer after,
        bool answering
    )
    {
        await using var tx = await conn.BeginTransactionAsync();
        var savedAt = await conn.ExecuteScalarAsync<DateTime>(
            """
            UPDATE attempt_answers SET selected_option_id = @OptionId, answer_text = @Text, flagged = @Flagged,
                   saved_at = CASE WHEN @answering THEN now() ELSE saved_at END
            WHERE attempt_id = @attemptId AND question_id = @questionId
            RETURNING COALESCE(saved_at, now())
            """,
            new { after.OptionId, after.Text, after.Flagged, answering, attemptId, questionId },
            tx
        );
        foreach (var type in EventsFor(before, after, answering))
            await conn.ExecuteAsync(
                """
                INSERT INTO attempt_events (attempt_id, event_type, question_id)
                VALUES (@attemptId, @type, @questionId)
                """,
                new { attemptId, type, questionId },
                tx
            );
        await tx.CommitAsync();
        return savedAt;
    }

    /// <summary>Compares the answer before and after to name what happened: SAVE, CHANGE, FLAG or UNFLAG.</summary>
    private static List<string> EventsFor(SavedAnswer before, SavedAnswer after, bool answering)
    {
        var events = new List<string>();
        if (answering && (after.OptionId != before.OptionId || after.Text != before.Text))
            events.Add(before.OptionId is null && before.Text is null ? "SAVE" : "CHANGE");
        if (after.Flagged != before.Flagged)
            events.Add(after.Flagged ? "FLAG" : "UNFLAG");
        return events;
    }
}

/// <summary>One answer as it is stored in attempt_answers.</summary>
public sealed record SavedAnswer(string Type, int? OptionId, string? Text, bool Flagged);
