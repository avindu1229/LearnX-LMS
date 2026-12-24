using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Identity;

/// <summary>Create admin accounts. Only a super admin may do this.</summary>
[ApiController]
[Route("api/admin/admins")]
[Authorize(Roles = Roles.Admin)]
public sealed class AdminAccountsController(
    UserStore userStore, AdminCreator adminCreator, IActivityLogger activity
) : ControllerBase
{
    /// <summary>
    /// Creates a normal admin. The super admin gives the new admin the email and temporary password.
    /// The new admin must change that password at first sign-in.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> CreateAdmin(CreateAdminRequest request)
    {
        var me = await userStore.FindByIdAsync(User.GetUserId());
        if (me is not { IsSuperAdmin: true })
            return this.Error(403, "Only a super admin can create admin accounts.");

        var id = await adminCreator.CreateAdminAsync(request.FullName, request.Email, request.TemporaryPassword);
        if (id is null)
            return this.Error(409, "This email is already registered.");

        await activity.LogAsync(id, ActivityTypes.AccountCreated, "Admin account created by super admin", me.Id);
        return StatusCode(201, await userStore.GetProfileAsync(id.Value));
    }
}
