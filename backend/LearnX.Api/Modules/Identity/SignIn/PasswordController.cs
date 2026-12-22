using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Email;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Identity;

/// <summary>Change a password, or reset a forgotten one by email.</summary>
[ApiController]
[Route("api/auth")]
public sealed class PasswordController(
    UserStore userStore, PasswordStore passwordStore, SessionStore sessionStore,
    IActivityLogger activity, IConfiguration config, IEmailSender email
) : ControllerBase
{
    /// <summary>A signed-in user picks a new password.</summary>
    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var user = await userStore.FindByIdAsync(User.GetUserId());
        if (user is null)
            return Unauthorized();
        if (!PasswordHasher.Verify(request.CurrentPassword, user.PasswordHash))
            return this.Error(400, "Current password is incorrect.");
        if (request.CurrentPassword == request.NewPassword)
            return this.Error(400, "The new password must be different from the current one.");

        await passwordStore.SetPasswordAsync(user.Id, request.NewPassword);
        // Session policy: sign out every other device, keep this one.
        await sessionStore.RevokeAllSessionsAsync(user.Id, keep: User.GetSessionId());
        await activity.LogAsync(user.Id, ActivityTypes.PasswordChanged, "Other sessions signed out");
        return NoContent();
    }

    /// <summary>Always answers the same way, so it cannot be used to find out who has an account.</summary>
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request)
    {
        var user = await userStore.FindByEmailAsync(request.Email);
        if (user is not null && user.Status == AccountStatus.Active)
        {
            var token = await passwordStore.CreateResetTokenAsync(user.Id);
            var baseUrl = config["APP_BASE_URL"] ?? $"{Request.Scheme}://{Request.Host}";
            await email.SendAsync(
                user.Email,
                "Reset your LearnX password",
                $"""
                Hello {user.FullName},

                Use this link to set a new password. It works once and expires in {PasswordStore.ResetTokenLifetime.TotalMinutes} minutes.

                {baseUrl}/reset-password?token={token}

                If you did not ask for this, you can ignore this email.
                """
            );
            await activity.LogAsync(user.Id, ActivityTypes.PasswordResetRequested);
        }
        return Ok(new { message = "If that email belongs to an account, a reset link has been sent." });
    }

    /// <summary>Saves a new password with the code from the email.</summary>
    [HttpPost("reset-password")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        var userId = await passwordStore.ConsumeResetTokenAsync(request.Token);
        if (userId is null)
            return this.Error(400, "This reset link is invalid or has expired.");

        await passwordStore.SetPasswordAsync(userId.Value, request.NewPassword);
        await sessionStore.RevokeAllSessionsAsync(userId.Value);
        await activity.LogAsync(userId, ActivityTypes.PasswordReset, "All sessions signed out");
        return Ok(new { message = "Password changed. You can sign in now." });
    }
}
