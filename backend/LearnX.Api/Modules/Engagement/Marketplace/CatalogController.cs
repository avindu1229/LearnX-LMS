namespace LearnX.Api.Modules.Engagement;

/// <summary>The course marketplace. Everybody can look at it, also without an account.</summary>
[ApiController]
[Route("api")]
public sealed class CatalogController(NpgsqlDataSource db) : ControllerBase
{
    /// <summary>The courses that students can buy.</summary>
    [HttpGet("catalog/courses")]
    [AllowAnonymous]
    public async Task<IActionResult> Catalog(
        [FromQuery] string? search,
        [FromQuery] int? subjectId,
        [FromQuery] string? subject,
        [FromQuery] PageQuery paging
    )
    {
        var me =
            User.Identity?.IsAuthenticated == true && User.GetRole() == Roles.Student ? User.GetUserId() : (int?)null;
        const string where = $"""
             WHERE {MonthForSale.CourseOnSaleSql}
               AND (@subject::text IS NULL OR s.name = @subject)
               AND (@subjectId::int IS NULL OR c.subject_id = @subjectId)
               AND (@search::text IS NULL OR c.title ILIKE '%' || @search || '%'
                   OR c.course_code ILIKE '%' || @search || '%' OR s.name ILIKE '%' || @search || '%'
                   OR u.full_name ILIKE '%' || @search || '%')
            """;
        const string from = " FROM courses c JOIN subjects s ON s.id = c.subject_id JOIN users u ON u.id = c.lecturer_id";
        var p = new
        {
            search = TextInput.Clean(search),
            subjectId,
            subject = TextInput.Clean(subject),
            paging.Limit,
            paging.Offset,
        };
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>("SELECT count(*)::int" + from + where, p);
        var ids = (
            await conn.QueryAsync<int>(
                "SELECT c.id" + from + where + " ORDER BY c.title LIMIT @Limit OFFSET @Offset",
                p
            )
        ).ToList();
        var items = new List<object>();
        foreach (var id in ids)
            items.Add(await CatalogReader.CatalogItemAsync(conn, id, me));
        return Ok(paging.ToResult(items, total));
    }

    /// <summary>One of these courses.</summary>
    [HttpGet("catalog/courses/{courseId:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> CatalogCourse(int courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        if (
            !await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS (SELECT 1 FROM courses WHERE id = @courseId AND status = 'PUBLISHED')",
                new { courseId }
            )
        )
            return NotFound();
        var me =
            User.Identity?.IsAuthenticated == true && User.GetRole() == Roles.Student ? User.GetUserId() : (int?)null;
        var topics = await conn.QueryAsync<string>(
            "SELECT name FROM course_topics WHERE course_id = @courseId ORDER BY order_no",
            new { courseId }
        );
        return Ok(
            new
            {
                course = await CatalogReader.CatalogItemAsync(conn, courseId, me),
                topics = topics.Select(t => new { name = t }),
            }
        );
    }
}
