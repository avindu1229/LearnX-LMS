namespace LearnX.Api.Modules.Engagement;

/// <summary>Announcements: list and open the ones I may see.</summary>
[ApiController]
[Route("api/announcements")]
[Authorize]
public sealed class AnnouncementsController(NpgsqlDataSource db, AnnouncementStore announcementStore) : ControllerBase
{
    /// <summary>The announcements that this user may see.</summary>
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] int? courseId, [FromQuery] PageQuery paging)
    {
        var p = new { me = User.GetUserId(), role = User.GetRole(), courseId, paging.Limit, paging.Offset };
        var where = " WHERE" + AnnouncementStore.Visible + " AND (@courseId::int IS NULL OR a.course_id = @courseId)";
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>(
            "SELECT count(*)::int FROM announcements a LEFT JOIN courses c ON c.id = a.course_id" + where,
            p
        );
        var rows = (
            await conn.QueryAsync<AnnouncementRow>(
                AnnouncementStore.Select
                    + where
                    + " ORDER BY a.published_at DESC, a.id DESC LIMIT @Limit OFFSET @Offset",
                p
            )
        ).AsList();
        return Ok(paging.ToResult(rows.Select(row => AnnouncementStore.ToDto(row, User)).ToList(), total));
    }

    /// <summary>One announcement.</summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var row = await announcementStore.LoadAsync(id, User, visibleOnly: true);
        return row is null ? NotFound() : Ok(AnnouncementStore.ToDto(row, User));
    }
}
