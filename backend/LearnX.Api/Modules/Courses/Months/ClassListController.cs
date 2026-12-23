namespace LearnX.Api.Modules.Courses;

/// <summary>Lists of classes for the class cards: my own classes, and the classes a student can choose from.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class ClassListController(PackageStore packageStore, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>GET /api/me/classes: every class that this lecturer teaches.</summary>
    [HttpGet("me/classes")]
    [Authorize(Roles = Roles.Lecturer)]
    public Task<IReadOnlyList<ClassWithCourse>> Mine() =>
        ListAsync("c.lecturer_id = @me AND (c.status <> 'ARCHIVED' OR c.hidden_reason IS NOT NULL)", null);

    /// <summary>GET /api/browse/classes: every class of the published courses, with what is inside.</summary>
    [HttpGet("browse/classes")]
    [Authorize(Roles = Roles.Student)]
    public Task<IReadOnlyList<ClassWithCourse>> Browse() =>
        ListAsync("c.status = 'PUBLISHED' AND c.hidden_reason IS NULL", User.GetUserId());

    /// <summary>Reads the courses, and puts every class next to its course.</summary>
    private async Task<IReadOnlyList<ClassWithCourse>> ListAsync(string where, int? studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var courses = (
            await conn.QueryAsync<CourseRow>(
                CourseStore.CourseSelect + $" WHERE {where} ORDER BY s.name, c.grade, c.title",
                new { me = User.GetUserId() }
            )
        ).AsList();
        var classes = await packageStore.PackagesAsync(courses.Select(c => c.Id).ToArray(), studentId);
        return courses
            .SelectMany(c => classes.Where(p => p.CourseId == c.Id).Select(p => new ClassWithCourse(p, c.ToSummary())))
            .ToList();
    }
}
