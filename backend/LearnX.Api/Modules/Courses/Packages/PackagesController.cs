using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Courses;

/// <summary>The classes of a lecturer's course (theory, revision, paper). Only an admin adds and removes them.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class PackagesController(
    CourseAccess access, PackageStore packageStore, CourseStore courseStore, NpgsqlDataSource db,
    INotificationService notifications
) : ControllerBase
{
    /// <summary>GET /api/courses/{id}/packages: the packages of a course.</summary>
    [HttpGet("courses/{courseId:int}/packages")]
    public async Task<IActionResult> Packages(int courseId)
    {
        if (!await access.CanViewCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        return Ok(await packageStore.PackagesAsync(courseId, User.IsInRole(Roles.Student) ? User.GetUserId() : null));
    }

    /// <summary>POST /api/courses/{id}/packages: a new package.</summary>
    [HttpPost("courses/{courseId:int}/packages")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Create(int courseId, PackageInput input)
    {
        if (await courseStore.CourseAsync(courseId) is not { } course)
            return NotFound();
        const string sql = """
            INSERT INTO course_packages (course_id, kind, name) VALUES (@courseId, @Kind, @Name) RETURNING id
            """;
        var answer = await SaveAsync(sql, new { courseId, input.Kind, Name = input.Name.Trim() }, 201);
        if (answer is ObjectResult { StatusCode: 201 })
            await TellLecturerAsync(course, input.Name.Trim());
        return answer;
    }

    /// <summary>PUT /api/packages/{id}: change the type or the name.</summary>
    [HttpPut("packages/{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Update(int id, PackageInput input)
    {
        if (await packageStore.PackageAsync(id) is null)
            return NotFound();
        const string sql = "UPDATE course_packages SET kind = @Kind, name = @Name WHERE id = @id RETURNING id";
        return await SaveAsync(sql, new { id, input.Kind, Name = input.Name.Trim() }, 200);
    }

    /// <summary>DELETE /api/packages/{id}: only a package that nothing uses.</summary>
    [HttpDelete("packages/{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id)
    {
        if (await packageStore.PackageAsync(id) is null)
            return NotFound();
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync("DELETE FROM course_packages WHERE id = @id", new { id });
            return NoContent();
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.ForeignKeyViolation)
        {
            return this.Error(409, "This class has topics or students, so it must stay.", ErrorCodes.InUse);
        }
    }

    /// <summary>Tells the lecturer that they can use the new class.</summary>
    private Task TellLecturerAsync(CourseRow course, string name) =>
        notifications.NotifyAsync(
            course.LecturerId,
            new NotificationRequest(
                "COURSE", "You have a new class", $"{name} was added to {course.Title}.",
                $"/courses/{course.Id}", "COURSE", course.Id
            )
        );

    /// <summary>Saves the package and sends it back. Two classes of a course cannot have the same name.</summary>
    private async Task<IActionResult> SaveAsync(string sql, object values, int status)
    {
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            var id = await conn.ExecuteScalarAsync<int>(sql, values);
            return StatusCode(status, await packageStore.PackageAsync(id));
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "This course already has a class with this name.", ErrorCodes.Duplicate);
        }
    }
}
