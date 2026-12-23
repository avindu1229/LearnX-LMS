namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Flashcard sets: list, open and delete.
/// Students make PRIVATE sets. A lecturer's sets are SHARED with the course.
/// </summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.StudentOrLecturer)]
public sealed class FlashcardsController(
    CourseAccess access, NpgsqlDataSource db, FlashcardStore flashcardStore,
    FlashcardAccess flashcardAccess
) : ControllerBase
{
    /// <summary>The flashcard sets that this user may see.</summary>
    [HttpGet("courses/{courseId:int}/flashcard-sets")]
    public async Task<IActionResult> List(int courseId, [FromQuery] int? topicId)
    {
        var me = User.GetUserId();
        if (!await access.CanViewCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        var lecturer = User.IsInRole(Roles.Lecturer);
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<FlashcardSetRow>(
            FlashcardStore.SetSelect
                + """
                 WHERE f.course_id = @courseId AND (@topicId::int IS NULL OR f.topic_id = @topicId)
                   AND f.status <> 'ARCHIVED'
                   AND (f.owner_id = @me OR (f.visibility = 'SHARED' 
                       AND (@lecturer OR (f.status = 'PUBLISHED' AND can_open_topic(@me, f.topic_id)))))
                 ORDER BY f.created_at DESC
                """,
            new { courseId, topicId, me, lecturer }
        );
        return Ok(rows.Select(r => FlashcardStore.ToDto(r, me)));
    }

    /// <summary>One set with its cards.</summary>
    [HttpGet("flashcard-sets/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var me = User.GetUserId();
        var set = await flashcardStore.LoadSetAsync(id, me);
        if (set is null || !await flashcardAccess.CanSeeAsync(set, User))
            return NotFound();
        return Ok(await flashcardStore.LoadDetailAsync(id, me));
    }

    /// <summary>Removes a set.</summary>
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
}
