namespace LearnX.Api.Modules.Identity;

/// <summary>Account status, lecturer approval and the admin numbers.</summary>
public sealed class AccountReviewStore(NpgsqlDataSource db)
{
    /// <summary>Lecturers who wait for approval, oldest first.</summary>
    public async Task<IReadOnlyList<ProfileRow>> GetPendingLecturersAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<ProfileRow>(
                UserStore.ProfileSelect
                    + " WHERE u.role = 'lecturer' AND lp.approval_status = 'PENDING' ORDER BY u.created_at"
            )
        ).ToList();
    }

    /// <summary>Changes an account's status.</summary>
    public async Task SetStatusAsync(int userId, string status)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE users SET status = @status, updated_at = now() WHERE id = @userId",
            new { userId, status }
        );
    }

    /// <summary>Saves the admin's decision about a lecturer.</summary>
    public async Task ReviewLecturerAsync(int userId, bool approve, string? reason, int adminId)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE lecturer_profiles SET approval_status = @approval, reviewed_by = @adminId,
                reviewed_at = now(), review_reason = @reason
            WHERE user_id = @userId
            """,
            new
            {
                userId,
                adminId,
                reason,
                approval = approve ? ApprovalStatus.Approved : ApprovalStatus.Rejected,
            },
            tx
        );
        await conn.ExecuteAsync(
            "UPDATE users SET status = @status, updated_at = now() WHERE id = @userId",
            new { userId, status = approve ? AccountStatus.Active : AccountStatus.Deactivated },
            tx
        );
        await tx.CommitAsync();
    }

    /// <summary>The numbers for the admin's pages.</summary>
    public async Task<AdminStats> GetStatsAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleAsync<AdminStats>(
            """
            SELECT
              (SELECT count(*)::int FROM users WHERE role = 'student')                AS students,
              (SELECT count(*)::int FROM users WHERE role = 'lecturer')               AS lecturers,
              (SELECT count(*)::int FROM users WHERE role = 'admin')                  AS admins,
              (SELECT count(*)::int FROM lecturer_profiles
                  WHERE approval_status = 'PENDING') AS pendinglecturers,
              (SELECT count(*)::int FROM users WHERE status = 'SUSPENDED')            AS suspended,
              (SELECT count(*)::int FROM users WHERE status = 'DEACTIVATED')          AS deactivated,
              (SELECT count(*)::int FROM courses)                                     AS courses,
              (SELECT count(*)::int FROM account_activity
                 WHERE activity_type = 'LOGIN_SUCCESS'
                   AND created_at >= date_trunc('day', now())) AS loginstoday,
              (SELECT count(*)::int FROM account_activity
                 WHERE activity_type IN ('LOGIN_FAILED', 'LOGIN_BLOCKED')
                   AND created_at >= date_trunc('day', now())) AS failedloginstoday,
              (SELECT count(*)::int FROM user_sessions WHERE revoked_at IS NULL
                  AND expires_at > now()) AS activesessions,
              (SELECT count(*)::int FROM users
                  WHERE created_at >= now() - interval '7 days') AS newusersthisweek
            """
        );
    }
}
