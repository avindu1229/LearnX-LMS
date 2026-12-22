using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Identity;

/// <summary>Activate, suspend or deactivate an account.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Admin)]
public sealed class AccountStatusController(
    UserStore userStore, AccountReviewStore accountReviewStore, SessionStore sessionStore,
    IActivityLogger activity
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

    /// <summary>Changes the status, if this step is allowed.</summary>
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
}
