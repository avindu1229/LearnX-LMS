using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Courses;

/// <summary>Make a new flashcard set: by hand or with the AI.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.StudentOrLecturer)]
public sealed class CreateFlashcardsController(
    FlashcardGenerator flashcardGenerator, NpgsqlDataSource db, FlashcardSaver flashcardSaver,
    FlashcardStore flashcardStore, CourseAccess access, TopicAccess topicAccess
) : ControllerBase
{
    /// <summary>Asks the AI to write the cards.</summary>
    [HttpPost("flashcard-sets/generate")]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> Generate(GenerateFlashcardsInput input)
    {
        var me = User.GetUserId();
        var (ok, error) = await CanCreateAsync(input.CourseId, input.TopicId, me);
        if (!ok)
            return error!;
        if (
            input.MaterialId is int materialId
            && !await flashcardGenerator.IsPublishedMaterialAsync(materialId, input.TopicId)
        )
            return this.Error(400, "Choose a published material of this topic.");

        await using var conn = await db.OpenConnectionAsync();
        var topicName = await conn.ExecuteScalarAsync<string>(
            "SELECT name FROM course_topics WHERE id = @TopicId",
            new { input.TopicId }
        );
        var cards = await flashcardGenerator.AskAiForCardsAsync(input, topicName, me, User.GetRole());
        var title = input.Title ?? $"{topicName}: AI flashcards";
        var id = await flashcardSaver.SaveNewAsync(
            input.CourseId,
            input.TopicId,
            me,
            User.IsInRole(Roles.Student),
            title,
            input.Language,
            "AI",
            cards
        );
        return StatusCode(201, await flashcardStore.LoadDetailAsync(id, me));
    }

    /// <summary>Saves cards that the user wrote.</summary>
    [HttpPost("flashcard-sets")]
    public async Task<IActionResult> Create(CreateFlashcardsInput input)
    {
        var me = User.GetUserId();
        var (ok, error) = await CanCreateAsync(input.CourseId, input.TopicId, me);
        if (!ok)
            return error!;
        var id = await flashcardSaver.SaveNewAsync(
            input.CourseId,
            input.TopicId,
            me,
            User.IsInRole(Roles.Student),
            input.Title.Trim(),
            input.Language,
            "MANUAL",
            input.Cards
        );
        return StatusCode(201, await flashcardStore.LoadDetailAsync(id, me));
    }

    /// <summary>Checks that this user may add cards to the course.</summary>
    private async Task<(bool, IActionResult?)> CanCreateAsync(int courseId, int topicId, int me)
    {
        var allowed = User.IsInRole(Roles.Student)
            ? await topicAccess.CanOpenAsync(topicId, me, Roles.Student)
            : await access.IsCourseLecturerAsync(courseId, me);
        if (!allowed)
            return (false, NotFound());
        if (await access.GetCourseIdForTopicAsync(topicId) != courseId)
            return (false, this.Error(400, "Choose a topic of this course."));
        return (true, null);
    }
}
