using LearnX.Api.Common.Files;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Courses;

/// <summary>Replace the file of a material, or read its text again.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class MaterialFileController(
    MaterialStore materialStore, CourseAccess access, IFileStorage files, NpgsqlDataSource db,
    MaterialIndexer materialIndexer
) : ControllerBase
{
    /// <summary>Replace the file of a FILE material. The old file stays on disk for history.</summary>
    [HttpPost("materials/{id:int}/file")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    [EnableRateLimiting("upload")]
    [RequestSizeLimit(30_000_000)]
    public async Task<IActionResult> ReplaceFile(int id, IFormFile file)
    {
        var row = await materialStore.LoadAsync(id, null);
        if (row is null || !await access.CanManageCourseAsync(row.CourseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        if (row.Kind != "FILE")
            return this.Error(409, "Only file materials have a file to replace.", ErrorCodes.InvalidState);
        var saved = await files.SaveAsync(file, FileCategory.Material, User.GetUserId());
        await using (var conn = await db.OpenConnectionAsync())
            await conn.ExecuteAsync(
                """
                UPDATE course_materials SET file_id = @fileId, text_status = 'PENDING', updated_at = now()
                WHERE id = @id
                """,
                new { id, fileId = saved.Id }
            );
        await materialIndexer.IndexAsync(id);
        return Ok((await materialStore.LoadAsync(id, null))!.ToDto(true));
    }

    /// <summary>Reads the text of the file again.</summary>
    [HttpPost("materials/{id:int}/reindex")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Reindex(int id)
    {
        var row = await materialStore.LoadAsync(id, null);
        if (row is null || !await access.CanManageCourseAsync(row.CourseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await materialIndexer.IndexAsync(id);
        return Accepted();
    }
}
