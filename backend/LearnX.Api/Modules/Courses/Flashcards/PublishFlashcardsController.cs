using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Courses;

/// <summary>A lecturer checks a set first, then publishes it for students, or archives it.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.StudentOrLecturer)]
public sealed class PublishFlashcardsController(
    FlashcardStore flashcardStore, CourseAccess access, NpgsqlDataSource db,
    INotificationService notifications
) : ControllerBase
{
    /// <summary>A lecturer publishes a reviewed SHARED set: students can now see it and are notified.</summary>
    [HttpPost("flashcard-sets/{id:int}/publish")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Publish(int id)
    {
        var me = User.GetUserId();
        var set = await flashcardStore.LoadSetAsync(id, me);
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
        return Ok(FlashcardStore.ToDto((await flashcardStore.LoadSetAsync(id, me))!, me));
    }

    /// <summary>Hides the set from the students.</summary>
    [HttpPost("flashcard-sets/{id:int}/archive")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Archive(int id)
    {
        var me = User.GetUserId();
        var set = await flashcardStore.LoadSetAsync(id, me);
        if (set is null || set.OwnerId != me)
            return NotFound();
        await using (var conn = await db.OpenConnectionAsync())
            await conn.ExecuteAsync(
                "UPDATE flashcard_sets SET status = 'ARCHIVED', updated_at = now() WHERE id = @id",
                new { id }
            );
        return Ok(FlashcardStore.ToDto((await flashcardStore.LoadSetAsync(id, me))!, me));
    }
}
