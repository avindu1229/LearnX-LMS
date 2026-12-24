namespace LearnX.Api.Modules.Identity;

/// <summary>All users: search and open an account, and see what happened in it.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Admin)]
public sealed class AdminUsersController(UserSearchStore userSearchStore, UserStore userStore) : ControllerBase
{
    /// <summary>GET /api/admin/users: search all accounts.</summary>
    [HttpGet("users")]
    public async Task<IActionResult> Users(
        [FromQuery] string? search,
        [FromQuery] string? role,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20
    )
    {
        if (search is { Length: > 100 })
            return this.Error(400, "Search text is too long.");
        role = role is Roles.Student or Roles.Lecturer or Roles.Admin ? role : null;
        status = status
            is AccountStatus.Pending
                or AccountStatus.Active
                or AccountStatus.Suspended
                or AccountStatus.Deactivated
            ? status
            : null;
        return Ok(
            await userSearchStore.SearchUsersAsync(
                search,
                role,
                status,
                Math.Max(page, 1),
                Math.Clamp(pageSize, 1, 100)
            )
        );
    }

    /// <summary>GET one account with its details.</summary>
    [HttpGet("users/{id:int}")]
    public async Task<IActionResult> GetUser(int id)
    {
        var profile = await userStore.GetProfileAsync(id);
        if (profile is null)
            return NotFound();
        var recent = await userSearchStore.GetActivityAsync(id, null, 1, 10);
        return Ok(new { profile, recentActivity = recent.Items });
    }

    /// <summary>Security activity for the whole platform (admin only).</summary>
    [HttpGet("activity")]
    public async Task<IActionResult> Activity(
        [FromQuery] int? userId,
        [FromQuery] string? type,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 30
    ) =>
        Ok(
            await userSearchStore.GetActivityAsync(
                userId,
                string.IsNullOrWhiteSpace(type) ? null : type,
                Math.Max(page, 1),
                Math.Clamp(pageSize, 1, 100)
            )
        );
}
