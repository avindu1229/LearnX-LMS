using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

namespace LearnX.Api.Modules.Identity;

/// <summary>Creates the secure cookie that keeps a user signed in.</summary>
public static class SignInCookie
{
    /// <summary>Creates a session and gives the browser the sign-in cookie.</summary>
    public static async Task SignInAsync(HttpContext http, UserRow user, Guid sessionId)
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

        await http.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity),
            new AuthenticationProperties { ExpiresUtc = DateTimeOffset.UtcNow.Add(SessionStore.SessionLifetime) }
        );
    }
}
