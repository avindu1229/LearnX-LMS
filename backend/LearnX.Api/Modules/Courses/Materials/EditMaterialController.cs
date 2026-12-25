namespace LearnX.Api.Modules.Courses;

/// <summary>Edit a material or archive it.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class EditMaterialController(
    MaterialStore materialStore, CourseAccess access, NpgsqlDataSource db,
    MonthNotifier monthNotifier
) : ControllerBase
{
    /// <summary>Saves changes to a material.</summary>
    [HttpPut("materials/{id:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Update(int id, MaterialUpdateInput input)
    {
        var row = await materialStore.LoadAsync(id, null);
        if (row is null || !await access.CanManageCourseAsync(row.CourseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(input.TopicId) != row.CourseId)
            return this.Error(400, "Choose a topic of this course.");
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE course_materials SET title = @Title, description = @Description, topic_id = @TopicId,
                language = @Language, status = @Status,
                lesson_date = COALESCE(@LessonDate, lesson_date),
                is_paper = kind <> 'VIDEO' AND COALESCE(@IsPaper, is_paper), published_at = CASE WHEN @Status = 'PUBLISHED'
              AND published_at IS NULL THEN now() ELSE published_at END, updated_at = now()
            WHERE id = @id
            """,
            new
            {
                id,
                Title = input.Title.Trim(),
                Description = TextInput.Clean(input.Description),
                input.TopicId,
                input.Language,
                input.Status,
                input.LessonDate,
                input.IsPaper,
            },
            tx
        );
        await conn.ExecuteAsync(
            "UPDATE material_sections SET topic_id = @TopicId WHERE material_id = @id",
            new { id, input.TopicId },
            tx
        );
        await tx.CommitAsync();
        if (input.Status == "PUBLISHED" && row.PublishedAt is null)
            await monthNotifier.MaterialAsync(row.CourseId, id, input.Title.Trim());
        return Ok((await materialStore.LoadAsync(id, null))!.ToDto(true));
    }

    /// <summary>"Delete" = archive: students stop seeing it, history (and the file) stays.</summary>
    [HttpDelete("materials/{id:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Archive(int id)
    {
        var row = await materialStore.LoadAsync(id, null);
        if (row is null || !await access.CanManageCourseAsync(row.CourseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE course_materials SET status = 'ARCHIVED', updated_at = now() WHERE id = @id",
            new { id }
        );
        return NoContent();
    }
}
