using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LearnX.Api.Modules.Identity;

/// <summary>Module 1: the signed-in user's own profile and Account Activity.</summary>
[ApiController]
[Route("api/profile")]
[Authorize]
public sealed class ProfileController(IdentityStore store, IActivityLogger activity) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var profile = await store.GetProfileAsync(User.GetUserId());
        return profile is null ? NotFound() : Ok(profile);
    }

    /// <summary>Students can change name and institution; lecturers name, department and qualification.</summary>
    [HttpPut]
    public async Task<IActionResult> Update(UpdateProfileRequest request)
    {
        var id = User.GetUserId();
        var role = User.GetRole();
        if (role == Roles.Lecturer && string.IsNullOrWhiteSpace(request.Department))
            return BadRequest(new { error = "Department is required." });

        var before = await store.GetProfileAsync(id);
        await store.UpdateProfileAsync(id, role, request);
        var after = await store.GetProfileAsync(id);

        var changed = new List<string>();
        if (before?.FullName != after?.FullName)
            changed.Add("name");
        if (before?.Institution != after?.Institution)
            changed.Add("institution");
        if (before?.Department != after?.Department)
            changed.Add("department");
        if (before?.Qualification != after?.Qualification)
            changed.Add("qualification");
        if (before?.PreferredLanguage != after?.PreferredLanguage)
            changed.Add("learning language");
        if (changed.Count > 0)
            await activity.LogAsync(id, ActivityTypes.ProfileUpdated, "Changed " + string.Join(", ", changed));

        return Ok(after);
    }

    /// <summary>The caller's own Account Activity. There is no id parameter, so nobody can read someone else's.</summary>
    [HttpGet("activity")]
    public async Task<IActionResult> MyActivity([FromQuery] int page = 1, [FromQuery] int pageSize = 20) =>
        Ok(await store.GetActivityAsync(User.GetUserId(), null, Math.Max(page, 1), Math.Clamp(pageSize, 1, 100)));

    /// <summary>When and where I last signed in, failed tries since then, open sessions.</summary>
    [HttpGet("security-summary")]
    public async Task<SecuritySummary> SecuritySummary() => await store.GetSecuritySummaryAsync(User.GetUserId());

    /// <summary>My open sessions. Session ids never leave the server; only "this device" is marked.</summary>
    [HttpGet("sessions")]
    public async Task<IEnumerable<SessionDto>> Sessions()
    {
        var current = User.GetSessionId();
        var rows = await store.GetSessionsAsync(User.GetUserId());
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
        await store.RevokeAllSessionsAsync(me, keep: User.GetSessionId());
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
