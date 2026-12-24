using LearnX.Api.Common.Files;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Courses;

/// <summary>Add a new material: a file, a note, a link or a recording.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class AddMaterialController(
    CourseAccess access, IFileStorage files, MaterialIndexer materialIndexer,
    MonthNotifier monthNotifier, MaterialStore materialStore, MaterialSaver materialSaver
) : ControllerBase
{
    /// <summary>Adds a file, a link or a note to a course.</summary>
    [HttpPost("courses/{courseId:int}/materials")]
    [Authorize(Roles = Roles.Lecturer)]
    [EnableRateLimiting("upload")]
    [RequestSizeLimit(30_000_000)]
    public async Task<IActionResult> Create(int courseId, [FromForm] MaterialForm form)
    {
        var me = User.GetUserId();
        if (!await access.CanManageCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(form.TopicId) != courseId)
            return this.Error(400, "Choose a topic of this course.");

        if (CheckNewMaterial(form) is { } problem)
            return this.Error(400, problem);

        var kind =
            form.File is not null ? "FILE"
            : string.IsNullOrWhiteSpace(form.Url) ? "NOTE"
            : form.IsRecording ? "VIDEO"
            : "LINK";
        int? fileId = null;
        if (form.File is not null)
            fileId = (await files.SaveAsync(form.File, FileCategory.Material, me)).Id; // bad file -> 413/415

        var id = await materialSaver.AddAsync(courseId, form, kind, fileId, me);
        if (kind is "FILE" or "NOTE")
            await materialIndexer.IndexAsync(id);
        if (form.Publish)
            await monthNotifier.MaterialAsync(courseId, id, form.Title.Trim());
        return StatusCode(201, (await materialStore.LoadAsync(id, null))!.ToDto(true));
    }

    /// <summary>A new material is exactly one thing: a file, a note or a link. Returns the problem, or null if it is fine.</summary>
    private static string? CheckNewMaterial(MaterialForm form)
    {
        var given = new[]
        {
            form.File is not null,
            !string.IsNullOrWhiteSpace(form.Text),
            !string.IsNullOrWhiteSpace(form.Url),
        };
        if (given.Count(yes => yes) != 1)
            return "Add exactly one of: a file, a note, or a link.";
        if (
            form.Url is { } url
            && !url.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
            && !url.StartsWith("http://", StringComparison.OrdinalIgnoreCase)
        )
            return "Links must start with https://";
        return null;
    }
}
