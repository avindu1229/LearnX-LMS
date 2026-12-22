using System.Security.Cryptography;
using Dapper;
using Npgsql;

namespace LearnX.Api.Common.Files;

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

/// <summary>
/// Stores files on the server's disk in FILE_STORAGE_PATH (Docker volume "storage" at /app/storage).
/// Each file gets a random GUID name, so a user can never choose or guess a path.
/// </summary>
public sealed class LocalFileStorage : IFileStorage
{
    private const int SignatureBytes = 512;
    private readonly NpgsqlDataSource db;
    private readonly string root;

    public LocalFileStorage(NpgsqlDataSource db, IConfiguration config, IWebHostEnvironment env)
    {
        this.db = db;
        root = config["FILE_STORAGE_PATH"] is { Length: > 0 } path
            ? path
            : Path.Combine(env.ContentRootPath, "storage");
        Directory.CreateDirectory(root);
    }

    public async Task<StoredFile> SaveAsync(IFormFile file, FileCategory category, int uploadedBy)
    {
        var rule = FileRules.ByCategory[category];
        var originalName = CleanName(file.FileName);
        var extension = Path.GetExtension(originalName).ToLowerInvariant();

        // 1. Extension must be on the list for this category.
        if (!rule.Extensions.Contains(extension))
            throw FileRejectedException.WrongType(rule.Extensions);
        // 2. Size (checked again while copying, because the header can lie).
        if (file.Length == 0)
            throw FileRejectedException.Empty();
        if (file.Length > rule.MaxBytes)
            throw FileRejectedException.TooLarge(rule.MaxBytes);

        var storageKey = Guid.NewGuid().ToString("N");
        var finalPath = Path.Combine(root, storageKey);
        var tempPath = finalPath + ".part";
        long size;
        string sha256;
        try
        {
            (size, sha256) = await CopyCheckedAsync(file, tempPath, extension, rule);
            File.Move(tempPath, finalPath);
        }
        catch
        {
            File.Delete(tempPath);
            throw;
        }

        var contentType = FileRules.ContentTypes[extension];
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            var id = await conn.ExecuteScalarAsync<int>(
                """
                INSERT INTO stored_files (category, original_name, storage_key, content_type, size_bytes, sha256, uploaded_by)
                VALUES (@category, @originalName, @storageKey, @contentType, @size, @sha256, @uploadedBy)
                RETURNING id
                """,
                new
                {
                    category = FileRules.ToDb(category),
                    originalName,
                    storageKey,
                    contentType,
                    size,
                    sha256,
                    uploadedBy,
                }
            );
            return new StoredFile(id, originalName, contentType, size, sha256);
        }
        catch
        {
            File.Delete(finalPath); // no orphan files on disk if the database insert fails
            throw;
        }
    }

    /// <summary>
    /// Copies the upload to a temporary file. While copying it checks the first bytes (the file must really be what its
    /// name says) and the real size, and it calculates the SHA-256 fingerprint.
    /// </summary>
    private static async Task<(long Size, string Sha256)> CopyCheckedAsync(
        IFormFile file, string tempPath, string extension, FileRules.Rule rule
    )
    {
        await using var input = file.OpenReadStream();
        await using var output = new FileStream(tempPath, FileMode.CreateNew, FileAccess.Write);
        var head = new byte[SignatureBytes];
        var headLength = await input.ReadAtLeastAsync(head, SignatureBytes, throwOnEndOfStream: false);
        if (!FileRules.SignatureMatches(extension, head.AsSpan(0, headLength)))
            throw FileRejectedException.WrongType(rule.Extensions);

        using var hash = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
        hash.AppendData(head, 0, headLength);
        await output.WriteAsync(head.AsMemory(0, headLength));
        long size = headLength;

        var buffer = new byte[81920];
        int read;
        while ((read = await input.ReadAsync(buffer)) > 0)
        {
            size += read;
            if (size > rule.MaxBytes)
                throw FileRejectedException.TooLarge(rule.MaxBytes);
            hash.AppendData(buffer, 0, read);
            await output.WriteAsync(buffer.AsMemory(0, read));
        }
        if (size == 0)
            throw FileRejectedException.Empty();
        return (size, Convert.ToHexStringLower(hash.GetHashAndReset()));
    }

    public async Task<(Stream Content, StoredFile Info)?> OpenAsync(int fileId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var row = await conn.QuerySingleOrDefaultAsync<FileRow>(
            "SELECT id, original_name, storage_key, content_type, size_bytes, sha256 FROM stored_files WHERE id = @fileId",
            new { fileId }
        );
        if (row is null)
            return null;
        var path = Path.Combine(root, row.StorageKey);
        if (!File.Exists(path))
            return null;
        Stream stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, useAsync: true);
        return (stream, new StoredFile(row.Id, row.OriginalName, row.ContentType, row.SizeBytes, row.Sha256));
    }

    public async Task DeleteAsync(int fileId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var key = await conn.ExecuteScalarAsync<string?>(
            "DELETE FROM stored_files WHERE id = @fileId RETURNING storage_key",
            new { fileId }
        );
        if (key is not null)
            File.Delete(Path.Combine(root, key));
    }

    /// <summary>Keeps only the file name part (no folders), without control characters, max 255 characters.</summary>
    public static string CleanName(string name)
    {
        var fileName = Path.GetFileName(name.Replace('\\', '/').Split('/')[^1]);
        var clean = new string(fileName.Where(c => !char.IsControl(c)).ToArray()).Trim();
        if (clean.Length == 0)
            clean = "file";
        if (clean.Length > 255)
        {
            var ext = Path.GetExtension(clean);
            clean = clean[..(255 - ext.Length)] + ext;
        }
        return clean;
    }

    private sealed class FileRow
    {
        public int Id { get; init; }
        public string OriginalName { get; init; } = "";
        public string StorageKey { get; init; } = "";
        public string ContentType { get; init; } = "";
        public long SizeBytes { get; init; }
        public string Sha256 { get; init; } = "";
    }
}
