using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Identity;

/// <summary>Devices where the user is signed in, and "sign out everywhere else".</summary>
[ApiController]
[Route("api/profile")]
[Authorize]
public sealed class DevicesController(SecurityStore securityStore, SessionStore sessionStore, IActivityLogger activity)
    : ControllerBase
{
    /// <summary>When and where I last signed in, failed tries since then, open sessions.</summary>
    [HttpGet("security-summary")]
    public async Task<SecuritySummary> SecuritySummary() =>
        await securityStore.GetSecuritySummaryAsync(User.GetUserId());

    /// <summary>My open sessions. Session ids never leave the server; only "this device" is marked.</summary>
    [HttpGet("sessions")]
    public async Task<IEnumerable<SessionDto>> Sessions()
    {
        var current = User.GetSessionId();
        var rows = await securityStore.GetSessionsAsync(User.GetUserId());
        return rows.Select(r => new SessionDto(
            r.CreatedAt,
            r.ExpiresAt,
            r.IpAddress,
            DeviceName(r.UserAgent),
            r.Id == current
        ));
    }

    /// <summary>Ends every session of mine except this one (e.g. after using a shared computer).</summary>
    [HttpPost("sessions/sign-out-others")]
    public async Task<IActionResult> SignOutOthers()
    {
        var me = User.GetUserId();
        await sessionStore.RevokeAllSessionsAsync(me, keep: User.GetSessionId());
        await activity.LogAsync(me, ActivityTypes.Logout, "Signed out all other devices");
        return NoContent();
    }

    /// <summary>"Chrome on Windows" from a user-agent string (rough, for display only).</summary>
    public static string DeviceName(string? agent)
    {
        if (string.IsNullOrWhiteSpace(agent))
            return "Unknown device";
        var browser =
            agent.Contains("Edg/") ? "Edge"
            : agent.Contains("OPR/") ? "Opera"
            : agent.Contains("Firefox/") ? "Firefox"
            : agent.Contains("Chrome/") ? "Chrome"
            : agent.Contains("Safari/") ? "Safari"
            : "Browser";
        var os =
            agent.Contains("Windows") ? "Windows"
            : agent.Contains("Android") ? "Android"
            : agent.Contains("iPhone") || agent.Contains("iPad") ? "iOS"
            : agent.Contains("Mac OS") ? "macOS"
            : agent.Contains("Linux") ? "Linux"
            : "another system";
        return $"{browser} on {os}";
    }
}
