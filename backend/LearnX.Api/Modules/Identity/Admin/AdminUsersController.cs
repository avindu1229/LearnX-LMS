using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Identity;

/// <summary>All users: search, open, and activate or suspend an account.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Admin)]
public sealed class AdminUsersController(
    UserSearchStore userSearchStore, UserStore userStore, AccountReviewStore accountReviewStore,
    SessionStore sessionStore, IActivityLogger activity
) : ControllerBase
{
    // Allowed account-status changes. Anything else is rejected (spec edge case: invalid transition).
    private static readonly Dictionary<string, string[]> Transitions = new()
    {
        [AccountStatus.Active] = [AccountStatus.Suspended, AccountStatus.Deactivated],
        [AccountStatus.Suspended] = [AccountStatus.Active, AccountStatus.Deactivated],
        [AccountStatus.Deactivated] = [AccountStatus.Active],
        [AccountStatus.Pending] = [], // use approve / reject instead
    };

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

    [HttpGet("users/{id:int}")]
    public async Task<IActionResult> GetUser(int id)
    {
        var profile = await userStore.GetProfileAsync(id);
        if (profile is null)
            return NotFound();
        var recent = await userSearchStore.GetActivityAsync(id, null, 1, 10);
        return Ok(new { profile, recentActivity = recent.Items });
    }

    [HttpPost("users/{id:int}/status")]
    public async Task<IActionResult> ChangeStatus(int id, ChangeStatusRequest request)
    {
        var adminId = User.GetUserId();
        if (id == adminId)
            return this.Error(400, "You cannot change the status of your own account.");

        var user = await userStore.FindByIdAsync(id);
        if (user is null)
            return NotFound();
        if (!Transitions[user.Status].Contains(request.Status))
            return this.Error(409, $"An account that is {user.Status} cannot be changed to {request.Status}.");

        await accountReviewStore.SetStatusAsync(id, request.Status);
        if (request.Status != AccountStatus.Active)
            await sessionStore.RevokeAllSessionsAsync(id);

        var description =
            $"{user.Status} → {request.Status}"
            + (string.IsNullOrWhiteSpace(request.Reason) ? "" : $": {request.Reason.Trim()}");
        await activity.LogAsync(id, ActivityTypes.StatusChanged, description, adminId);
        return Ok(await userStore.GetProfileAsync(id));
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
