namespace LearnX.Api.Modules.Identity;

/// <summary>Creates admin accounts.</summary>
public sealed class AdminCreator(NpgsqlDataSource db)
{
    /// <summary>
    /// Creates a normal admin with a temporary password, which must be changed at the first sign-in.
    /// Returns null if the email was taken.
    /// </summary>
    public async Task<int?> CreateAdminAsync(string fullName, string email, string temporaryPassword)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int?>(
            """
            INSERT INTO users (full_name, email, password_hash, role, status, must_change_password)
            VALUES (@fullName, @email, @hash, 'admin', 'ACTIVE', true)
            ON CONFLICT ((lower(email))) DO NOTHING
            RETURNING id
            """,
            new
            {
                fullName = fullName.Trim(),
                email = email.Trim(),
                hash = PasswordHasher.Hash(temporaryPassword),
            }
        );
    }

    /// <summary>Creates the first admin, from the .env file. Does nothing if the email already exists.</summary>
    public async Task<int?> CreateFirstAdminIfMissingAsync(string fullName, string email, string password)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int?>(
            """
            INSERT INTO users (full_name, email, password_hash, role, status)
            VALUES (@fullName, @email, @hash, 'admin', 'ACTIVE')
            ON CONFLICT ((lower(email))) DO NOTHING
            RETURNING id
            """,
            new
            {
                fullName,
                email,
                hash = PasswordHasher.Hash(password),
            }
        );
    }

    /// <summary>Makes the admin with this email a super admin. Other roles are never changed.</summary>
    public async Task MakeSuperAdminAsync(string email)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE users SET is_super_admin = true, updated_at = now()
            WHERE lower(email) = lower(@email) AND role = 'admin' AND NOT is_super_admin
            """,
            new { email }
        );
    }
}
