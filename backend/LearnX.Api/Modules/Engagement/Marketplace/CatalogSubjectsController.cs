namespace LearnX.Api.Modules.Engagement;

/// <summary>The subjects in the marketplace, for the filter buttons at the top.</summary>
[ApiController]
[Route("api")]
public sealed class CatalogSubjectsController(NpgsqlDataSource db) : ControllerBase
{
    /// <summary>GET /api/catalog/subjects: only subjects that have a course on sale, with the number of courses.</summary>
    [HttpGet("catalog/subjects")]
    [AllowAnonymous]
    public async Task<IActionResult> Subjects()
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<(string Name, int Courses)>(
            $"""
            SELECT s.name, count(*)::int FROM courses c JOIN subjects s ON s.id = c.subject_id
            WHERE {MonthForSale.CourseOnSaleSql} GROUP BY s.name ORDER BY s.name
            """
        );
        return Ok(rows.Select(s => new { name = s.Name, courses = s.Courses }));
    }
}
