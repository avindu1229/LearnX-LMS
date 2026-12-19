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
        if (before?.FullName != after?.FullName) changed.Add("name");
        if (before?.Institution != after?.Institution) changed.Add("institution");
        if (before?.Department != after?.Department) changed.Add("department");
        if (before?.Qualification != after?.Qualification) changed.Add("qualification");
        if (changed.Count > 0)
            await activity.LogAsync(id, ActivityTypes.ProfileUpdated, "Changed " + string.Join(", ", changed));

        return Ok(after);
    }

    /// <summary>The caller's own Account Activity. There is no id parameter, so nobody can read someone else's.</summary>
    [HttpGet("activity")]
    public async Task<IActionResult> MyActivity([FromQuery] int page = 1, [FromQuery] int pageSize = 20) =>
        Ok(await store.GetActivityAsync(User.GetUserId(), null, Math.Max(page, 1), Math.Clamp(pageSize, 1, 100)));
}
