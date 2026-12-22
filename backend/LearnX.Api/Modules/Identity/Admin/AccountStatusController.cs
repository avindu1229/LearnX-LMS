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
    /// <summary>Changes the status, if this step is allowed.</summary>
    [HttpPost("users/{id:int}/status")]
    public async Task<IActionResult> ChangeStatus(int id, ChangeStatusRequest request)
    {
        var adminId = User.GetUserId();
        if (id == adminId)
            return this.Error(400, "You cannot change the status of your own account.");

        var user = await userStore.GetProfileAsync(id);
        if (user is null)
            return NotFound();
        var me = await userStore.FindByIdAsync(adminId);
        if (!AccountStatusRules.MayChange(user.Role, me is { IsSuperAdmin: true }))
            return this.Error(403, "Only a super admin can change an admin account.");
        var problem = AccountStatusRules.FindProblem(user.Status, request.Status, user.ApprovalStatus);
        if (problem is not null)
            return this.Error(409, problem);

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
