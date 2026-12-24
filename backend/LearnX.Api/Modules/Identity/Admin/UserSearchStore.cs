namespace LearnX.Api.Modules.Identity;

/// <summary>User list and account activity for the admin.</summary>
public sealed class UserSearchStore(NpgsqlDataSource db)
{
    /// <summary>What happened in one account, newest first.</summary>
    public async Task<PagedResult<ActivityRow>> GetActivityAsync(int? userId, string? type, int page, int pageSize)
    {
        await using var conn = await db.OpenConnectionAsync();
        var args = new
        {
            userId,
            type,
            limit = pageSize,
            offset = (page - 1) * pageSize,
        };
        const string where =
            "WHERE (@userId::int IS NULL OR a.user_id = @userId) AND (@type::text IS NULL OR a.activity_type = @type)";
        var total = await conn.ExecuteScalarAsync<int>($"SELECT count(*) FROM account_activity a {where}", args);
        var items = (
            await conn.QueryAsync<ActivityRow>(
                $"""
                SELECT a.id, a.user_id, u.full_name AS user_name, a.activity_type, a.description,
                       actor.full_name AS actor_name, a.ip_address, a.user_agent, a.created_at
                FROM account_activity a
                LEFT JOIN users u ON u.id = a.user_id
                LEFT JOIN users actor ON actor.id = a.actor_id
                {where}
                ORDER BY a.created_at DESC, a.id DESC
                LIMIT @limit OFFSET @offset
                """,
                args
            )
        ).ToList();
        return new PagedResult<ActivityRow>(items, total, page, pageSize);
    }

    /// <summary>One page of users that match the search.</summary>
    public async Task<PagedResult<ProfileRow>> SearchUsersAsync(
        string? search, string? role, string? status, int page, int pageSize
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        var args = new
        {
            search = string.IsNullOrWhiteSpace(search) ? null : "%" + EscapeLike(search.Trim()) + "%",
            role,
            status,
            limit = pageSize,
            offset = (page - 1) * pageSize,
        };
        const string where = """
            WHERE (@role::text IS NULL OR u.role = @role)
              AND (@status::text IS NULL OR u.status = @status)
              AND (@search::text IS NULL OR u.full_name ILIKE @search OR u.email ILIKE @search
                   OR sp.student_number ILIKE @search OR lp.lecturer_number ILIKE @search)
            """;
        var total = await conn.ExecuteScalarAsync<int>(
            $"""
            SELECT count(*) FROM users u
            LEFT JOIN student_profiles sp ON sp.user_id = u.id
            LEFT JOIN lecturer_profiles lp ON lp.user_id = u.id
            {where}
            """,
            args
        );
        var items = (
            await conn.QueryAsync<ProfileRow>(
                $"{UserStore.ProfileSelect} {where} ORDER BY u.created_at DESC LIMIT @limit OFFSET @offset",
                args
            )
        ).ToList();
        return new PagedResult<ProfileRow>(items, total, page, pageSize);
    }

    /// <summary>Makes % and _ normal letters, so they do not act as wildcards.</summary>
    private static string EscapeLike(string s) => s.Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_");
}
