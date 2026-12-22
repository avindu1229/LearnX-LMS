namespace LearnX.Api.Modules.Identity;

/// <summary>Security facts for the user's own profile: devices and last sign-ins.</summary>
public sealed class SecurityStore(NpgsqlDataSource db)
{
    /// <summary>Security summary for the signed-in user (no session ids, no other users).</summary>
    public async Task<SecuritySummary> GetSecuritySummaryAsync(int userId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleAsync<SecuritySummary>(
            """
            WITH last_ok AS (
                SELECT created_at, ip_address FROM account_activity
                WHERE user_id = @userId AND activity_type = 'LOGIN_SUCCESS'
                ORDER BY created_at DESC OFFSET 1 LIMIT 1)
            SELECT (SELECT created_at FROM last_ok) AS last_sign_in_at,
                   (SELECT ip_address FROM last_ok) AS last_sign_in_ip,
                   (SELECT count(*)::int FROM account_activity
                      WHERE user_id = @userId AND activity_type IN ('LOGIN_FAILED', 'LOGIN_BLOCKED')
                        AND created_at > COALESCE((SELECT created_at FROM last_ok),
                            '-infinity')) AS failed_since_last_sign_in,
                   (SELECT count(*)::int FROM user_sessions
                      WHERE user_id = @userId AND revoked_at IS NULL AND expires_at > now()) AS active_sessions,
                   (SELECT max(created_at) FROM account_activity
                      WHERE user_id = @userId AND activity_type IN ('PASSWORD_CHANGED',
                          'PASSWORD_RESET')) AS password_changed_at
            """,
            new { userId }
        );
    }

    /// <summary>The devices where this user is signed in.</summary>
    public async Task<IReadOnlyList<SessionRow>> GetSessionsAsync(int userId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<SessionRow>(
                """
                SELECT id, created_at, expires_at, ip_address, user_agent FROM user_sessions
                WHERE user_id = @userId AND revoked_at IS NULL AND expires_at > now()
                ORDER BY created_at DESC
                """,
                new { userId }
            )
        ).AsList();
    }
}
