namespace LearnX.Api.Common.Files;

/// <summary>
/// Stores files on the server's disk in FILE_STORAGE_PATH (Docker volume "storage" at /app/storage).
/// Each file gets a random GUID name, so a user can never choose or guess a path.
/// </summary>
public sealed class LocalFileStorage : IFileStorage
{
    private readonly NpgsqlDataSource db;

    /// <summary>The folder where all uploads are saved.</summary>
    private readonly string root;

    public LocalFileStorage(NpgsqlDataSource db, IConfiguration config, IWebHostEnvironment env)
    {
        this.db = db;
        root = config["FILE_STORAGE_PATH"] is { Length: > 0 } path
            ? path
            : Path.Combine(env.ContentRootPath, "storage");
        Directory.CreateDirectory(root);
    }

    /// <summary>Checks the upload, saves it on the disk and adds its details to the database.</summary>
    public async Task<StoredFile> SaveAsync(IFormFile file, FileCategory category, int uploadedBy)
    {
        var rule = FileRules.ByCategory[category];
        var name = UploadCopy.CleanName(file.FileName);
        var extension = Path.GetExtension(name).ToLowerInvariant();
        UploadCopy.CheckRules(file, extension, rule);

        var storageKey = Guid.NewGuid().ToString("N");
        var finalPath = Path.Combine(root, storageKey);
        var (size, sha256) = await SaveOnDiskAsync(file, finalPath, extension, rule);
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            var details = new StoredFile(0, name, FileRules.ContentTypes[extension], size, sha256);
            return details with
            {
                Id = await StoredFileTable.InsertAsync(conn, details, storageKey, category, uploadedBy),
            };
        }
        catch
        {
            File.Delete(finalPath); // no orphan files on disk if the database insert fails
            throw;
        }
    }

    /// <summary>Writes to a ".part" file first, so a half-finished upload is never seen as a real file.</summary>
    private static async Task<(long Size, string Sha256)> SaveOnDiskAsync(
        IFormFile file, string finalPath, string extension, FileRules.Rule rule
    )
    {
        var tempPath = finalPath + ".part";
        try
        {
            var result = await UploadCopy.CopyCheckedAsync(file, tempPath, extension, rule);
            File.Move(tempPath, finalPath);
            return result;
        }
        catch
        {
            File.Delete(tempPath);
            throw;
        }
    }

    /// <summary>Finds the file and opens it for reading.</summary>
    public async Task<(Stream Content, StoredFile Info)?> OpenAsync(int fileId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var row = await StoredFileTable.FindAsync(conn, fileId);
        if (row is null)
            return null;
        var path = Path.Combine(root, row.StorageKey);
        if (!File.Exists(path))
            return null;
        Stream stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, useAsync: true);
        return (stream, new StoredFile(row.Id, row.OriginalName, row.ContentType, row.SizeBytes, row.Sha256));
    }

    /// <summary>Removes the database row, then the file on the disk.</summary>
    public async Task DeleteAsync(int fileId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var key = await StoredFileTable.DeleteAsync(conn, fileId);
        if (key is not null)
            File.Delete(Path.Combine(root, key));
    }
}
