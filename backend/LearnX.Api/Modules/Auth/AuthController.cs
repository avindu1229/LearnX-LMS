using System.Security.Claims;
using LearnX.Api.Common;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace LearnX.Api.Modules.Auth;

[ApiController]
[Route("api/auth")]
public class AuthController(UserRepository users, IPasswordHasher<User> hasher) : ControllerBase
{
    // Public sign-up. Students can sign in straight away. Teachers must be approved by an admin first.
    // Admins are never created here.
    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<ActionResult> Register(RegisterRequest request)
    {
        var hash = hasher.HashPassword(null!, request.Password);

        if (request.Role == Roles.Teacher)
        {
            if (string.IsNullOrWhiteSpace(request.Subject) || string.IsNullOrWhiteSpace(request.Qualification))
            {
                return BadRequest(new { message = "Teachers must give their subject and qualification." });
            }
            var created = await users.RegisterTeacherAsync(request.FullName, request.Email, hash, request.Subject, request.Qualification);
            if (!created)
            {
                return Conflict(new { message = "An account with this email already exists." });
            }
            return Accepted(new { message = "Registration received. An administrator must approve your account before you can sign in." });
        }

        var user = await users.CreateAsync(Roles.Student, request.FullName, request.Email, hash, Statuses.Active);
        if (user is null)
        {
            return Conflict(new { message = "An account with this email already exists." });
        }

        await SignInAsync(user);
        return Ok(UserDto.From(user));
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<UserDto>> Login(LoginRequest request)
    {
        var user = await users.FindByEmailAsync(request.Email);
        if (user is null)
        {
            // Do the same amount of work as for a real account so timing does not reveal which emails exist.
            hasher.HashPassword(null!, request.Password);
            return Unauthorized(new { message = "Wrong email or password." });
        }
        if (hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new { message = "Wrong email or password." });
        }

        // The password was right, so it is safe to explain why the account cannot sign in yet.
        if (user.Status == Statuses.Pending)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Your account is waiting for administrator approval." });
        }
        if (user.Status == Statuses.Rejected)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Your registration was not approved." });
        }

        await SignInAsync(user);
        return UserDto.From(user);
    }

    [AllowAnonymous]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync();
        return NoContent();
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var user = await users.FindByIdAsync(User.GetUserId());
        if (user is null || user.Status != Statuses.Active)
        {
            return Unauthorized();
        }
        return UserDto.From(user);
    }

    private Task SignInAsync(User user)
    {
        var identity = new ClaimsIdentity(
            [
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.FullName),
                new Claim(ClaimTypes.Role, user.Role),
            ],
            CookieAuthenticationDefaults.AuthenticationScheme);

        return HttpContext.SignInAsync(new ClaimsPrincipal(identity));
    }
}
