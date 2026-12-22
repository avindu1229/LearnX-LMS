using System.Security.Claims;

namespace LearnX.Api.Common.Security;

/// <summary>
/// Who is calling. ALWAYS take the user id from here, never from the request body or URL:
///     var me = User.GetUserId();
/// </summary>
public static class CurrentUser
{
    public const string SessionIdClaim = "sid";

    public static int GetUserId(this ClaimsPrincipal user) =>
        int.Parse(
            user.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? throw new InvalidOperationException("Endpoint is missing [Authorize].")
        );

    public static string GetRole(this ClaimsPrincipal user) => user.FindFirstValue(ClaimTypes.Role) ?? "";

    public static Guid GetSessionId(this ClaimsPrincipal user) =>
        Guid.Parse(user.FindFirstValue(SessionIdClaim) ?? Guid.Empty.ToString());

    public static string? GetIp(this HttpContext http) => http.Connection.RemoteIpAddress?.ToString();

    public static string? GetUserAgent(this HttpContext http)
    {
        var agent = http.Request.Headers.UserAgent.ToString();
        return agent.Length > 300 ? agent[..300] : agent;
    }
}
