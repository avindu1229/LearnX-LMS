using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Identity;

/// <summary>Helps a lecturer who cannot sign in: the admin sets a new temporary password.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Admin)]
public sealed class LecturerPasswordController(
    UserStore userStore, PasswordStore passwordStore, SessionStore sessionStore, IActivityLogger activity
) : ControllerBase
{
    /// <summary>
    /// Saves the temporary password, removes the "too many wrong passwords" lock and signs out all devices.
    /// The lecturer can sign in with it at once, and sees a reminder to change it.
    /// </summary>
    [HttpPost("lecturers/{id:int}/temporary-password")]
    public async Task<IActionResult> SetTemporaryPassword(int id, TemporaryPasswordRequest request)
    {
        var lecturer = await userStore.GetProfileAsync(id);
        if (lecturer is null || lecturer.Role != Roles.Lecturer)
            return NotFound();
        if (lecturer.Status != AccountStatus.Active)
            return this.Error(409, "This account is not active. Activate it first.");

        await passwordStore.SetTemporaryPasswordAsync(id, request.TemporaryPassword);
        await sessionStore.RevokeAllSessionsAsync(id);
        await activity.LogAsync(id, ActivityTypes.PasswordReset, "Temporary password set by admin", User.GetUserId());
        return NoContent();
    }
}
