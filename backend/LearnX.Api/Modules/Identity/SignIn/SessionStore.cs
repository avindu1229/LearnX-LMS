namespace LearnX.Api.Modules.Identity;

/// <summary>Sign-in sessions and the lock after too many wrong passwords.</summary>
public sealed class SessionStore(NpgsqlDataSource db)
{
    /// <summary>How long a user stays signed in.</summary>
    public static readonly TimeSpan SessionLifetime = TimeSpan.FromHours(8);

    /// <summary>After this many wrong passwords the account is locked for a while.</summary>
    public const int MaxFailedLogins = 5;

    /// <summary>How long the lock lasts.</summary>
    public static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);

    /// <summary>Counts a failed password. Returns true if the account is now locked.</summary>
    public async Task<bool> RecordFailedLoginAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            """
            UPDATE users SET
                failed_login_count = CASE WHEN failed_login_count + 1 >= @max THEN 0 ELSE failed_login_count + 1 END,
                locked_until = CASE WHEN failed_login_count + 1 >= @max THEN now() + @lockout ELSE locked_until END
            WHERE id = @id
            RETURNING COALESCE(locked_until > now(), false)
            """,
            new { id, max = MaxFailedLogins, lockout = LockoutDuration }
        );
    }

    /// <summary>Forgets old wrong passwords after a good sign-in.</summary>
    public async Task ClearFailedLoginsAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE users SET failed_login_count = 0, locked_until = NULL WHERE id = @id",
            new { id }
        );
    }

    /// <summary>Saves a new sign-in session.</summary>
    public async Task<Guid> CreateSessionAsync(int userId, string? ip, string? userAgent)
    {
        var id = Guid.NewGuid();
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            INSERT INTO user_sessions (id, user_id, expires_at, ip_address, user_agent)
            VALUES (@id, @userId, now() + @lifetime, @ip, @userAgent)
            """,
            new { id, userId, lifetime = SessionLifetime, ip, userAgent }
        );
        return id;
    }

    /// <summary>Ends one session.</summary>
    public async Task RevokeSessionAsync(Guid sessionId)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE user_sessions SET revoked_at = now() WHERE id = @sessionId AND revoked_at IS NULL",
            new { sessionId }
        );
    }

    /// <summary>Signs the user out everywhere, except <paramref name="keep"/> if given.</summary>
    public async Task RevokeAllSessionsAsync(int userId, Guid? keep = null)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE user_sessions SET revoked_at = now() WHERE user_id = @userId AND revoked_at IS NULL
              AND id IS DISTINCT FROM @keep
            """,
            new { userId, keep }
        );
    }
}
