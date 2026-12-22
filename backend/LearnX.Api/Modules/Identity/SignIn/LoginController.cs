using LearnX.Api.Common.Activity;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Identity;

/// <summary>Sign in, sign out and "who am I?".</summary>
[ApiController]
[Route("api/auth")]
public sealed class LoginController(UserStore userStore, IActivityLogger activity, SessionStore sessionStore)
    : ControllerBase
{
    /// <summary>Checks the email and password, then signs the user in.</summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        const string invalid = "Invalid email or password.";
        var user = await userStore.FindByEmailAsync(request.Email);

        if (user is null)
        {
            PasswordHasher.Verify(request.Password, PasswordHasher.DummyHash); // same timing as a real check
            await activity.LogAsync(null, ActivityTypes.LoginFailed, "Unknown email");
            return this.Error(401, invalid);
        }

        if (user.LockedUntil > DateTime.UtcNow)
        {
            await activity.LogAsync(user.Id, ActivityTypes.LoginBlocked, "Account temporarily locked");
            return this.Error(429, "Too many failed attempts. Try again in a few minutes.");
        }

        if (!PasswordHasher.Verify(request.Password, user.PasswordHash))
        {
            var locked = await sessionStore.RecordFailedLoginAsync(user.Id);
            await activity.LogAsync(
                user.Id,
                ActivityTypes.LoginFailed,
                locked
                    ? $"Wrong password; locked for {SessionStore.LockoutDuration.TotalMinutes} minutes"
                    : "Wrong password"
            );
            return this.Error(401, invalid);
        }

        // The status is only revealed after the right password, so it does not leak who has an account.
        if (user.Status != AccountStatus.Active)
        {
            await activity.LogAsync(user.Id, ActivityTypes.LoginBlocked, $"Account is {user.Status}");
            return this.Error(403, ClosedAccountMessage(user.Status));
        }

        await sessionStore.ClearFailedLoginsAsync(user.Id);
        var sessionId = await sessionStore.CreateSessionAsync(user.Id, HttpContext.GetIp(), HttpContext.GetUserAgent());
        await SignInCookie.SignInAsync(HttpContext, user, sessionId);
        await activity.LogAsync(user.Id, ActivityTypes.LoginSuccess);

        return Ok(UserMapper.ToDto(user));
    }

    /// <summary>Tells the user why the account cannot be used.</summary>
    private static string ClosedAccountMessage(string status) =>
        status switch
        {
            AccountStatus.Pending => "Your account is waiting for admin approval.",
            AccountStatus.Suspended => "Your account is suspended. Please contact the administrator.",
            _ => "Your account is deactivated. Please contact the administrator.",
        };

    /// <summary>Ends the session and removes the cookie.</summary>
    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout()
    {
        await sessionStore.RevokeSessionAsync(User.GetSessionId());
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        await activity.LogAsync(User.GetUserId(), ActivityTypes.Logout);
        return NoContent();
    }

    /// <summary>The signed-in user. The frontend calls this on start-up to restore the session.</summary>
    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var user = await userStore.FindByIdAsync(User.GetUserId());
        return user is null ? Unauthorized() : Ok(UserMapper.ToDto(user));
    }
}
