namespace LearnX.Api.Modules.Courses;

/// <summary>The lecturer adds a month to a class, gives it a title, or deletes an empty one.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class MonthsController(
    CourseAccess access, PackageStore packageStore, MonthStore monthStore, NpgsqlDataSource db
) : ControllerBase
{
    /// <summary>POST /api/packages/{id}/months: a new month.</summary>
    [HttpPost("packages/{packageId:int}/months")]
    public async Task<IActionResult> Add(int packageId, MonthInput input)
    {
        if (!await IsMineAsync(packageId))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int?>(
            """
            INSERT INTO class_months (package_id, period, title) VALUES (@packageId, @Period, @title)
            ON CONFLICT (package_id, period) DO NOTHING RETURNING id
            """,
            new { packageId, input.Period, title = TextInput.Clean(input.Title) }
        );
        return id is null
            ? this.Error(409, "This class already has this month.", ErrorCodes.Duplicate)
            : StatusCode(201, await monthStore.MonthAsync(id.Value));
    }

    /// <summary>PUT /api/months/{id}: a new title.</summary>
    [HttpPut("months/{id:int}")]
    public async Task<IActionResult> Rename(int id, MonthTitleInput input)
    {
        if (await monthStore.MonthAsync(id) is not { } month || !await IsMineAsync(month.PackageId))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE class_months SET title = @title WHERE id = @id",
            new { id, title = TextInput.Clean(input.Title) }
        );
        return Ok(await monthStore.MonthAsync(id));
    }

    /// <summary>DELETE /api/months/{id}: only a month that nothing uses.</summary>
    [HttpDelete("months/{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        if (await monthStore.MonthAsync(id) is not { } month || !await IsMineAsync(month.PackageId))
            return NotFound();
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync("DELETE FROM class_months WHERE id = @id", new { id });
            return NoContent();
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.ForeignKeyViolation)
        {
            return this.Error(409, "This month has topics, live classes or students, so it must stay.", ErrorCodes.InUse);
        }
    }

    /// <summary>True when the class belongs to a course of this lecturer.</summary>
    private async Task<bool> IsMineAsync(int packageId) =>
        await packageStore.PackageAsync(packageId) is { } found
        && await access.CanManageCourseAsync(found.CourseId, User.GetUserId(), User.GetRole());
}
