using LearnX.Api.Common.Engagement;

namespace LearnX.Api.Modules.Courses;

/// <summary>Saves reviews and gives XP for 10 cards in one day.</summary>
public sealed class ReviewStore(IEngagementService engagement)
{
    /// <summary>Remembers the new box and the next review date for this student and card.</summary>
    public static Task SaveReviewAsync(NpgsqlConnection conn, int me, ReviewInput input, int newBox, DateTime due) =>
        conn.ExecuteAsync(
            """
            INSERT INTO flashcard_reviews (student_id, flashcard_id, box, next_due_at, last_rating,
                review_count, last_reviewed_at)
            VALUES (@me, @CardId, @newBox, @due, @Rating, 1, now())
            ON CONFLICT (student_id, flashcard_id) DO UPDATE
               SET box = @newBox, next_due_at = @due, last_rating = @Rating,
                   review_count = flashcard_reviews.review_count + 1, last_reviewed_at = now()
            """,
            new { me, input.CardId, newBox, due, input.Rating }
        );

    /// <summary>10 reviewed cards in one day (Sri Lanka time) earn XP. The day number makes sure it counts once.</summary>
    public async Task GiveDailyXpAsync(NpgsqlConnection conn, int me, int courseId)
    {
        var today = await conn.ExecuteScalarAsync<int>(
            """
            SELECT count(*)::int FROM flashcard_reviews WHERE student_id = @me
              AND last_reviewed_at >= date_trunc('day',
                  now() AT TIME ZONE 'Asia/Colombo') AT TIME ZONE 'Asia/Colombo'
            """,
            new { me }
        );
        if (today < 10)
            return;
        var now = TimeZoneInfo.ConvertTimeBySystemTimeZoneId(DateTime.UtcNow, "Asia/Colombo");
        var day = int.Parse(now.ToString("yyyyMMdd"));
        await engagement.RecordActivityAsync(me, LearningActivity.FlashcardsReviewed, "FLASHCARD_DAY", day, courseId);
    }
}
