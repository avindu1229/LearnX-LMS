using System.Security.Claims;

namespace LearnX.Api.Common.Security;

/// <summary>
/// Who is calling. ALWAYS take the user id from here, never from the request body or URL:
///     var me = User.GetUserId();
/// </summary>
public static class CurrentUser
{
    /// <summary>The name of the session id inside the sign-in cookie.</summary>
    public const string SessionIdClaim = "sid";

    /// <summary>The id of the signed-in user.</summary>
    public static int GetUserId(this ClaimsPrincipal user) =>
        int.Parse(
            user.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? throw new InvalidOperationException("Endpoint is missing [Authorize].")
        );

    /// <summary>The role of the signed-in user: student, lecturer or admin.</summary>
    public static string GetRole(this ClaimsPrincipal user) => user.FindFirstValue(ClaimTypes.Role) ?? "";

    /// <summary>The id of this sign-in session.</summary>
    public static Guid GetSessionId(this ClaimsPrincipal user) =>
        Guid.Parse(user.FindFirstValue(SessionIdClaim) ?? Guid.Empty.ToString());

    /// <summary>The internet address of the user.</summary>
    public static string? GetIp(this HttpContext http) => http.Connection.RemoteIpAddress?.ToString();

    /// <summary>The browser and device text that the browser sends.</summary>
    public static string? GetUserAgent(this HttpContext http)
    {
        var agent = http.Request.Headers.UserAgent.ToString();
        return agent.Length > 300 ? agent[..300] : agent;
    }
}
