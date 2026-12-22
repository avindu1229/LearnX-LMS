namespace LearnX.Api.Modules.Courses;

/// <summary>Subjects: everyone signed in can read them, only an admin can change them.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class SubjectsController(SubjectStore subjectStore, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>All subjects.</summary>
    [HttpGet("subjects")]
    public async Task<IReadOnlyList<SubjectDto>> Subjects() => await subjectStore.SubjectsAsync();

    /// <summary>Adds a subject.</summary>
    [HttpPost("admin/subjects")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> CreateSubject(SubjectInput input)
    {
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            var id = await conn.ExecuteScalarAsync<int>(
                "INSERT INTO subjects (name, description) VALUES (@Name, @Description) RETURNING id",
                new { Name = input.Name.Trim(), Description = TextInput.Clean(input.Description) }
            );
            return StatusCode(201, await subjectStore.SubjectAsync(id));
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "A subject with this name already exists.", ErrorCodes.Duplicate);
        }
    }

    /// <summary>Saves changes to a subject.</summary>
    [HttpPut("admin/subjects/{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> UpdateSubject(int id, SubjectInput input)
    {
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            var n = await conn.ExecuteAsync(
                "UPDATE subjects SET name = @Name, description = @Description WHERE id = @id",
                new
                {
                    id,
                    Name = input.Name.Trim(),
                    Description = TextInput.Clean(input.Description),
                }
            );
            return n == 0 ? NotFound() : Ok(await subjectStore.SubjectAsync(id));
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "A subject with this name already exists.", ErrorCodes.Duplicate);
        }
    }

    /// <summary>Removes a subject that no course uses.</summary>
    [HttpDelete("admin/subjects/{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> DeleteSubject(int id)
    {
        var subject = await subjectStore.SubjectAsync(id);
        if (subject is null)
            return NotFound();
        if (subject.CourseCount > 0)
            return this.Error(409, "This subject still has courses. Move or delete them first.", ErrorCodes.InUse);
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM subjects WHERE id = @id", new { id });
        return NoContent();
    }
}
