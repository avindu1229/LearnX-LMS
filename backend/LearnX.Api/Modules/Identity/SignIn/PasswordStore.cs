using System.Security.Cryptography;
using System.Text;

namespace LearnX.Api.Modules.Identity;

/// <summary>Saves new passwords and one-time reset codes. Only the hash is stored, never the password.</summary>
public sealed class PasswordStore(NpgsqlDataSource db)
{
    /// <summary>How long a reset link works.</summary>
    public static readonly TimeSpan ResetTokenLifetime = TimeSpan.FromMinutes(30);

    /// <summary>Saves a password that the user picked.</summary>
    public Task SetPasswordAsync(int userId, string newPassword) => SaveHashAsync(userId, newPassword, false);

    /// <summary>Saves a password that an admin picked. The user is asked to change it.</summary>
    public Task SetTemporaryPasswordAsync(int userId, string password) => SaveHashAsync(userId, password, true);

    /// <summary>Saves the hash of a new password, and removes the lock after wrong passwords.</summary>
    private async Task SaveHashAsync(int userId, string password, bool mustChange)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE users SET password_hash = @hash, must_change_password = @mustChange,
                failed_login_count = 0, locked_until = NULL, updated_at = now()
            WHERE id = @userId
            """,
            new { userId, mustChange, hash = PasswordHasher.Hash(password) }
        );
    }

    /// <summary>Creates a single-use reset token. Only its hash is stored; the raw token goes in the email.</summary>
    public async Task<string> CreateResetTokenAsync(int userId)
    {
        var token = Convert
            .ToBase64String(RandomNumberGenerator.GetBytes(32))
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE password_reset_tokens SET used_at = now() WHERE user_id = @userId AND used_at IS NULL",
            new { userId }
        );
        await conn.ExecuteAsync(
            """
            INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
            VALUES (@userId, @hash, now() + @lifetime)
            """,
            new
            {
                userId,
                hash = Sha256(token),
                lifetime = ResetTokenLifetime,
            }
        );
        return token;
    }

    /// <summary>Marks the token used and returns its user, or null if it is unknown, used or expired.</summary>
    public async Task<int?> ConsumeResetTokenAsync(string token)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int?>(
            """
            UPDATE password_reset_tokens SET used_at = now()
            WHERE token_hash = @hash AND used_at IS NULL AND expires_at > now()
            RETURNING user_id
            """,
            new { hash = Sha256(token) }
        );
    }

    /// <summary>Hashes a reset code. Only the hash is saved in the database.</summary>
    private static string Sha256(string value) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
}
