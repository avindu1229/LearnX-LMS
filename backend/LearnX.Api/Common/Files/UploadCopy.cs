using System.Security.Cryptography;

namespace LearnX.Api.Common.Files;

/// <summary>Copies an upload to the disk and checks it on the way.</summary>
public static class UploadCopy
{
    /// <summary>How many first bytes we read to see what the file really is.</summary>
    private const int SignatureBytes = 512;

    /// <summary>Quick checks before we save anything: the file type and the size.</summary>
    public static void CheckRules(IFormFile file, string extension, FileRules.Rule rule)
    {
        if (!rule.Extensions.Contains(extension))
            throw FileRejectedException.WrongType(rule.Extensions);
        // The size is checked again while copying, because the browser can send a wrong size.
        if (file.Length == 0)
            throw FileRejectedException.Empty();
        if (file.Length > rule.MaxBytes)
            throw FileRejectedException.TooLarge(rule.MaxBytes);
    }

    /// <summary>
    /// Copies the upload to a temporary file. While copying it checks the first bytes (the file must really be what its
    /// name says) and the real size, and it calculates the SHA-256 fingerprint.
    /// </summary>
    public static async Task<(long Size, string Sha256)> CopyCheckedAsync(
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
}
