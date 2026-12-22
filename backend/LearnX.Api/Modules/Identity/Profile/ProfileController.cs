using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Identity;

/// <summary>The user's own profile and activity.</summary>
[ApiController]
[Route("api/profile")]
[Authorize]
public sealed class ProfileController(UserStore userStore, IActivityLogger activity, UserSearchStore userSearchStore)
    : ControllerBase
{
    /// <summary>GET my own profile.</summary>
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var profile = await userStore.GetProfileAsync(User.GetUserId());
        return profile is null ? NotFound() : Ok(profile);
    }

    /// <summary>Saves my name, phone and the details of my role (school, or department and qualification).</summary>
    [HttpPut]
    public async Task<IActionResult> Update(UpdateProfileRequest request)
    {
        var id = User.GetUserId();
        var role = User.GetRole();
        if (role == Roles.Lecturer && string.IsNullOrWhiteSpace(request.Department))
            return BadRequest(new { error = "Department is required." });

        var before = await userStore.GetProfileAsync(id);
        await userStore.UpdateProfileAsync(id, role, request);
        var after = await userStore.GetProfileAsync(id);

        var changed = new List<string>();
        if (before?.FullName != after?.FullName)
            changed.Add("name");
        if (before?.Phone != after?.Phone)
            changed.Add("phone number");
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
        Ok(
            await userSearchStore.GetActivityAsync(
                User.GetUserId(),
                null,
                Math.Max(page, 1),
                Math.Clamp(pageSize, 1, 100)
            )
        );
}
