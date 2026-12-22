namespace LearnX.Api.Common.Files;

/// <summary>The SQL for the stored_files table: one row for every uploaded file.</summary>
public static class StoredFileTable
{
    /// <summary>Adds a row and returns its new id.</summary>
    public static Task<int> InsertAsync(
        NpgsqlConnection conn, StoredFile file, string storageKey, FileCategory category, int uploadedBy
    ) =>
        conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO stored_files
                (category, original_name, storage_key, content_type, size_bytes, sha256, uploaded_by)
            VALUES
                (@category, @OriginalName, @storageKey, @ContentType, @SizeBytes, @Sha256, @uploadedBy)
            RETURNING id
            """,
            new
            {
                category = FileRules.ToDb(category),
                file.OriginalName,
                storageKey,
                file.ContentType,
                file.SizeBytes,
                file.Sha256,
                uploadedBy,
            }
        );

    /// <summary>Finds the details of one file, or null.</summary>
    public static Task<FileRow?> FindAsync(NpgsqlConnection conn, int fileId) =>
        conn.QuerySingleOrDefaultAsync<FileRow>(
            """
            SELECT id, original_name, storage_key, content_type, size_bytes, sha256
            FROM stored_files WHERE id = @fileId
            """,
            new { fileId }
        );

    /// <summary>Removes the row and returns the name of the file on the disk.</summary>
    public static Task<string?> DeleteAsync(NpgsqlConnection conn, int fileId) =>
        conn.ExecuteScalarAsync<string?>(
            "DELETE FROM stored_files WHERE id = @fileId RETURNING storage_key",
            new { fileId }
        );
}

/// <summary>One row of the stored_files table.</summary>
public sealed class FileRow
{
    public int Id { get; init; }
    public string OriginalName { get; init; } = "";
    public string StorageKey { get; init; } = "";
    public string ContentType { get; init; } = "";
    public long SizeBytes { get; init; }
    public string Sha256 { get; init; } = "";
}
