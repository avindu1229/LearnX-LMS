namespace LearnX.Api.Common.Files;

/// <summary>The details we keep about one uploaded file.</summary>
public sealed record StoredFile(int Id, string OriginalName, string ContentType, long SizeBytes, string Sha256);

/// <summary>
/// Saves and opens uploaded files for EVERY module (owner: team lead). Example:
///     var saved = await files.SaveAsync(form.File, FileCategory.Material, User.GetUserId());
///     // store saved.Id in your own table (e.g. course_materials.file_id)
/// Downloads: check access first, then  return this.FileResult(stream, info);
/// </summary>
public interface IFileStorage
{
    /// <summary>Checks type, signature and size, writes the file, adds a stored_files row. Throws FileRejectedException (413/415).</summary>
    Task<StoredFile> SaveAsync(IFormFile file, FileCategory category, int uploadedBy);

    /// <summary>The file's content and details, or null if it does not exist. Dispose the stream.</summary>
    Task<(Stream Content, StoredFile Info)?> OpenAsync(int fileId);

    /// <summary>Removes the row and the file on disk. Remove your own table's reference first.</summary>
    Task DeleteAsync(int fileId);
}
