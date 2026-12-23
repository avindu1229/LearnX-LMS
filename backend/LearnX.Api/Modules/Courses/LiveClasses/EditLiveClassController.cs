namespace LearnX.Api.Modules.Courses;

/// <summary>The lecturer of a course adds, changes and deletes its live classes.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class EditLiveClassController(
    CourseAccess access, PackageStore packageStore, LiveClassStore store, LiveClassSaver saver, MonthNotifier notifier
) : ControllerBase
{
    /// <summary>POST /api/courses/{id}/live-classes: a new class. Students who can join get a message.</summary>
    [HttpPost("courses/{courseId:int}/live-classes")]
    public async Task<IActionResult> Create(int courseId, LiveClassInput input)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        if (await FindProblemAsync(courseId, input) is { } problem)
            return this.Error(400, problem);
        var saved = (await store.OneAsync(await saver.AddAsync(courseId, input)))!;
        await notifier.LiveClassAsync(saved);
        return StatusCode(201, saved);
    }

    /// <summary>PUT /api/live-classes/{id}: change the time, the link or the package.</summary>
    [HttpPut("live-classes/{id:int}")]
    public async Task<IActionResult> Update(int id, LiveClassInput input)
    {
        if (await MineAsync(id) is not { } old)
            return NotFound();
        if (await FindProblemAsync(old.CourseId, input) is { } problem)
            return this.Error(400, problem);
        return Ok(await store.OneAsync(await saver.UpdateAsync(id, input)));
    }

    /// <summary>DELETE /api/live-classes/{id}.</summary>
    [HttpDelete("live-classes/{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        if (await MineAsync(id) is null)
            return NotFound();
        await saver.DeleteAsync(id);
        return NoContent();
    }

    /// <summary>The class, if it belongs to a course of this lecturer.</summary>
    private async Task<LiveClassDto?> MineAsync(int id) =>
        await store.OneAsync(id) is { } found
        && await access.CanManageCourseAsync(found.CourseId, User.GetUserId(), User.GetRole())
            ? found
            : null;

    /// <summary>Says what is wrong with the form, or null when it is fine.</summary>
    private async Task<string?> FindProblemAsync(int courseId, LiveClassInput input)
    {
        if (input.StartsAt.AddMinutes(input.Minutes) <= DateTimeOffset.UtcNow)
            return "Choose a date and time in the future.";
        if (input.PackageId is int id && (await packageStore.PackageAsync(id))?.CourseId != courseId)
            return "Choose a package of this course.";
        return null;
    }
}
