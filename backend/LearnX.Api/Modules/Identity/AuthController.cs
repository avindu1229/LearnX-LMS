using System.Security.Claims;
using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Email;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Identity;

/// <summary>Module 1: registration, login/logout, password recovery and change.</summary>
[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    IdentityStore store, IActivityLogger activity, IEmailSender email, IConfiguration config
) : ControllerBase
{
    private bool LecturerSelfRegistration => config.GetValue<bool>("Features:LecturerSelfRegistration");

    /// <summary>Public settings the sign-up pages need.</summary>
    [HttpGet("config")]
    [AllowAnonymous]
    public object GetConfig() => new { lecturerSelfRegistration = LecturerSelfRegistration };

    [HttpPost("register/student")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> RegisterStudent(RegisterStudentRequest request)
    {
        if (await store.EmailExistsAsync(request.Email))
            return this.Error(409, "This email is already registered.");
        var created = await store.CreateStudentAsync(request);
        if (created is null)
            return this.Error(409, "This email is already registered.");

        var (id, studentNumber) = created.Value;
        await activity.LogAsync(id, ActivityTypes.AccountCreated, $"Student account registered ({studentNumber})");
        return StatusCode(201, new { message = "Account created. You can sign in now.", studentNumber });
    }

    /// <summary>
    /// Lecturer self-registration (account starts PENDING until an admin approves it).
    /// Turned off by default: the team decided admins create lecturer accounts.
    /// Set Features__LecturerSelfRegistration=true to turn it on.
    /// </summary>
    [HttpPost("register/lecturer")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> RegisterLecturer(RegisterLecturerRequest request)
    {
        if (!LecturerSelfRegistration)
            return NotFound();
        if (await store.EmailExistsAsync(request.Email))
            return this.Error(409, "This email is already registered.");
        if (await store.LecturerNumberExistsAsync(request.LecturerNumber))
            return this.Error(409, "This lecturer number is already registered.");

        var id = await store.CreateLecturerAsync(
            request.FullName,
            request.Email,
            request.Password,
            request.LecturerNumber,
            request.Department,
            request.Qualification,
            AccountStatus.Pending,
            mustChangePassword: false,
            approvedBy: null
        );
        if (id is null)
            return this.Error(409, "This email or lecturer number is already registered.");

        await activity.LogAsync(id, ActivityTypes.AccountCreated, "Lecturer registered; waiting for admin approval");
        return StatusCode(201, new { message = "Application sent. You can sign in after an admin approves it." });
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        const string invalid = "Invalid email or password.";
        var user = await store.FindByEmailAsync(request.Email);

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
            var locked = await store.RecordFailedLoginAsync(user.Id);
            await activity.LogAsync(
                user.Id,
                ActivityTypes.LoginFailed,
                locked
                    ? $"Wrong password; locked for {IdentityStore.LockoutDuration.TotalMinutes} minutes"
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

        await store.ClearFailedLoginsAsync(user.Id);
        var sessionId = await store.CreateSessionAsync(user.Id, HttpContext.GetIp(), HttpContext.GetUserAgent());
        await SignInAsync(user, sessionId);
        await activity.LogAsync(user.Id, ActivityTypes.LoginSuccess);

        return Ok(ToDto(user));
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout()
    {
        await store.RevokeSessionAsync(User.GetSessionId());
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        await activity.LogAsync(User.GetUserId(), ActivityTypes.Logout);
        return NoContent();
    }

    /// <summary>The signed-in user. The frontend calls this on start-up to restore the session.</summary>
    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var user = await store.FindByIdAsync(User.GetUserId());
        return user is null ? Unauthorized() : Ok(ToDto(user));
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var user = await store.FindByIdAsync(User.GetUserId());
        if (user is null)
            return Unauthorized();
        if (!PasswordHasher.Verify(request.CurrentPassword, user.PasswordHash))
            return this.Error(400, "Current password is incorrect.");
        if (request.CurrentPassword == request.NewPassword)
            return this.Error(400, "The new password must be different from the current one.");

        await store.SetPasswordAsync(user.Id, request.NewPassword);
        // Session policy: sign out every other device, keep this one.
        await store.RevokeAllSessionsAsync(user.Id, keep: User.GetSessionId());
        await activity.LogAsync(user.Id, ActivityTypes.PasswordChanged, "Other sessions signed out");
        return NoContent();
    }

    /// <summary>Always answers the same way, so it cannot be used to find out who has an account.</summary>
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request)
    {
        var user = await store.FindByEmailAsync(request.Email);
        if (user is not null && user.Status == AccountStatus.Active)
        {
            var token = await store.CreateResetTokenAsync(user.Id);
            var baseUrl = config["APP_BASE_URL"] ?? $"{Request.Scheme}://{Request.Host}";
            await email.SendAsync(
                user.Email,
                "Reset your LearnX password",
                $"""
                Hello {user.FullName},

                Use this link to set a new password. It works once and expires in {IdentityStore.ResetTokenLifetime.TotalMinutes} minutes.

                {baseUrl}/reset-password?token={token}

                If you did not ask for this, you can ignore this email.
                """
            );
            await activity.LogAsync(user.Id, ActivityTypes.PasswordResetRequested);
        }
        return Ok(new { message = "If that email belongs to an account, a reset link has been sent." });
    }

    [HttpPost("reset-password")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        var userId = await store.ConsumeResetTokenAsync(request.Token);
        if (userId is null)
            return this.Error(400, "This reset link is invalid or has expired.");

        await store.SetPasswordAsync(userId.Value, request.NewPassword);
        await store.RevokeAllSessionsAsync(userId.Value);
        await activity.LogAsync(userId, ActivityTypes.PasswordReset, "All sessions signed out");
        return Ok(new { message = "Password changed. You can sign in now." });
    }

    private async Task SignInAsync(UserRow user, Guid sessionId)
    {
        var identity = new ClaimsIdentity(
            [
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.FullName),
                new Claim(ClaimTypes.Role, user.Role),
                new Claim(CurrentUser.SessionIdClaim, sessionId.ToString()),
            ],
            CookieAuthenticationDefaults.AuthenticationScheme
        );

        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity),
            new AuthenticationProperties { ExpiresUtc = DateTimeOffset.UtcNow.Add(IdentityStore.SessionLifetime) }
        );
    }

    private static UserDto ToDto(UserRow u) => new(u.Id, u.FullName, u.Email, u.Role, u.Status, u.MustChangePassword);

    /// <summary>Tells the user why the account cannot be used.</summary>
    private static string ClosedAccountMessage(string status) =>
        status switch
        {
            AccountStatus.Pending => "Your account is waiting for admin approval.",
            AccountStatus.Suspended => "Your account is suspended. Please contact the administrator.",
            _ => "Your account is deactivated. Please contact the administrator.",
        };
}
