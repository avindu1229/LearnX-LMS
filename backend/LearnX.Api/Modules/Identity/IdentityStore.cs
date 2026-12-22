using System.Security.Cryptography;
using System.Text;
using Dapper;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using Npgsql;

namespace LearnX.Api.Modules.Identity;

/// <summary>All Module 1 SQL lives here. Controllers stay small and readable.</summary>
public sealed class IdentityStore(NpgsqlDataSource db)
{
    public static readonly TimeSpan SessionLifetime = TimeSpan.FromHours(8);
    public static readonly TimeSpan ResetTokenLifetime = TimeSpan.FromMinutes(30);
    public const int MaxFailedLogins = 5;
    public static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);

    private const string ProfileSelect = """
        SELECT u.id, u.full_name, u.email, u.role, u.status, u.created_at,
               sp.student_number, sp.institution, sp.preferred_language,
               lp.lecturer_number, lp.department, lp.qualification, lp.approval_status
        FROM users u
        LEFT JOIN student_profiles sp ON sp.user_id = u.id
        LEFT JOIN lecturer_profiles lp ON lp.user_id = u.id
        """;

    // ---------- Users ----------

    public async Task<UserRow?> FindByEmailAsync(string email)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<UserRow>(
            "SELECT * FROM users WHERE lower(email) = lower(@email)",
            new { email }
        );
    }

    public async Task<UserRow?> FindByIdAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<UserRow>("SELECT * FROM users WHERE id = @id", new { id });
    }

    public async Task<ProfileRow?> GetProfileAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<ProfileRow>(ProfileSelect + " WHERE u.id = @id", new { id });
    }

    public async Task<bool> EmailExistsAsync(string email)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM users WHERE lower(email) = lower(@email))",
            new { email }
        );
    }

    public async Task<bool> LecturerNumberExistsAsync(string number)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM lecturer_profiles WHERE lower(lecturer_number) = lower(@number))",
            new { number }
        );
    }

    /// <summary>
    /// Creates USER + STUDENT_PROFILE in one transaction. The database picks the student number (e.g. 001A).
    /// Returns null if the email was taken.
    /// </summary>
    public async Task<(int Id, string StudentNumber)?> CreateStudentAsync(RegisterStudentRequest r)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        try
        {
            var id = await InsertUserAsync(
                conn,
                tx,
                r.FullName,
                r.Email,
                PasswordHasher.Hash(r.Password),
                Roles.Student,
                AccountStatus.Active,
                false
            );
            var number = await conn.ExecuteScalarAsync<string>(
                "INSERT INTO student_profiles (user_id, student_number, institution, preferred_language) VALUES (@id, next_student_number(), @Institution, @Lang) RETURNING student_number",
                new
                {
                    id,
                    Institution = Clean(r.Institution),
                    Lang = r.PreferredLanguage ?? "EN",
                },
                tx
            );
            await tx.CommitAsync();
            return (id, number!);
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return null;
        }
    }

    /// <summary>Creates USER + LECTURER_PROFILE. Returns null if a unique value was taken.</summary>
    public async Task<int?> CreateLecturerAsync(
        string fullName, string email, string password, string lecturerNumber, string department,
        string? qualification, string status, bool mustChangePassword, int? approvedBy
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        try
        {
            var id = await InsertUserAsync(
                conn,
                tx,
                fullName,
                email,
                PasswordHasher.Hash(password),
                Roles.Lecturer,
                status,
                mustChangePassword
            );
            await conn.ExecuteAsync(
                """
                INSERT INTO lecturer_profiles (user_id, lecturer_number, department, qualification, approval_status, reviewed_by, reviewed_at)
                VALUES (@id, @lecturerNumber, @department, @qualification, @approval, @approvedBy, CASE WHEN @approvedBy IS NULL THEN NULL ELSE now() END)
                """,
                new
                {
                    id,
                    lecturerNumber,
                    department,
                    qualification = Clean(qualification),
                    approvedBy,
                    approval = approvedBy is null ? "PENDING" : "APPROVED",
                },
                tx
            );
            await tx.CommitAsync();
            return id;
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return null;
        }
    }

    public async Task<int?> CreateAdminIfMissingAsync(string fullName, string email, string password)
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

    private static Task<int> InsertUserAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, string fullName, string email, string hash,
        string role, string status, bool mustChangePassword
    ) =>
        conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO users (full_name, email, password_hash, role, status, must_change_password)
            VALUES (@fullName, @email, @hash, @role, @status, @mustChangePassword)
            RETURNING id
            """,
            new { fullName = fullName.Trim(), email = email.Trim(), hash, role, status, mustChangePassword },
            tx
        );

    public async Task UpdateProfileAsync(int id, string role, UpdateProfileRequest r)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            "UPDATE users SET full_name = @name, updated_at = now() WHERE id = @id",
            new { id, name = r.FullName.Trim() },
            tx
        );
        if (role == Roles.Student)
            await conn.ExecuteAsync(
                "UPDATE student_profiles SET institution = @inst, preferred_language = COALESCE(@lang, preferred_language) WHERE user_id = @id",
                new
                {
                    id,
                    inst = Clean(r.Institution),
                    lang = r.PreferredLanguage,
                },
                tx
            );
        if (role == Roles.Lecturer && !string.IsNullOrWhiteSpace(r.Department))
            await conn.ExecuteAsync(
                "UPDATE lecturer_profiles SET department = @dept, qualification = @qual WHERE user_id = @id",
                new
                {
                    id,
                    dept = r.Department.Trim(),
                    qual = Clean(r.Qualification),
                },
                tx
            );
        await tx.CommitAsync();
    }

    // ---------- Login protection ----------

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

    public async Task ClearFailedLoginsAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE users SET failed_login_count = 0, locked_until = NULL WHERE id = @id",
            new { id }
        );
    }

    // ---------- Sessions ----------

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
            "UPDATE user_sessions SET revoked_at = now() WHERE user_id = @userId AND revoked_at IS NULL AND id IS DISTINCT FROM @keep",
            new { userId, keep }
        );
    }

    // ---------- Passwords ----------

    public async Task SetPasswordAsync(int userId, string newPassword)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE users SET password_hash = @hash, must_change_password = false,
                failed_login_count = 0, locked_until = NULL, updated_at = now()
            WHERE id = @userId
            """,
            new { userId, hash = PasswordHasher.Hash(newPassword) }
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
            "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (@userId, @hash, now() + @lifetime)",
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

    // ---------- Activity ----------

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

    // ---------- Admin ----------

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
                $"{ProfileSelect} {where} ORDER BY u.created_at DESC LIMIT @limit OFFSET @offset",
                args
            )
        ).ToList();
        return new PagedResult<ProfileRow>(items, total, page, pageSize);
    }

    public async Task<IReadOnlyList<ProfileRow>> GetPendingLecturersAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<ProfileRow>(
                ProfileSelect + " WHERE u.role = 'lecturer' AND lp.approval_status = 'PENDING' ORDER BY u.created_at"
            )
        ).ToList();
    }

    public async Task SetStatusAsync(int userId, string status)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE users SET status = @status, updated_at = now() WHERE id = @userId",
            new { userId, status }
        );
    }

    public async Task ReviewLecturerAsync(int userId, bool approve, int adminId)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE lecturer_profiles SET approval_status = @approval, reviewed_by = @adminId, reviewed_at = now()
            WHERE user_id = @userId
            """,
            new
            {
                userId,
                adminId,
                approval = approve ? "APPROVED" : "REJECTED",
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

    public async Task<AdminStats> GetStatsAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleAsync<AdminStats>(
            """
            SELECT
              (SELECT count(*)::int FROM users WHERE role = 'student')                AS students,
              (SELECT count(*)::int FROM users WHERE role = 'lecturer')               AS lecturers,
              (SELECT count(*)::int FROM users WHERE role = 'admin')                  AS admins,
              (SELECT count(*)::int FROM lecturer_profiles WHERE approval_status = 'PENDING') AS pendinglecturers,
              (SELECT count(*)::int FROM users WHERE status = 'SUSPENDED')            AS suspended,
              (SELECT count(*)::int FROM users WHERE status = 'DEACTIVATED')          AS deactivated,
              (SELECT count(*)::int FROM courses)                                     AS courses,
              (SELECT count(*)::int FROM account_activity
                 WHERE activity_type = 'LOGIN_SUCCESS' AND created_at >= date_trunc('day', now())) AS loginstoday,
              (SELECT count(*)::int FROM account_activity
                 WHERE activity_type IN ('LOGIN_FAILED', 'LOGIN_BLOCKED') AND created_at >= date_trunc('day', now())) AS failedloginstoday,
              (SELECT count(*)::int FROM user_sessions WHERE revoked_at IS NULL AND expires_at > now()) AS activesessions,
              (SELECT count(*)::int FROM users WHERE created_at >= now() - interval '7 days') AS newusersthisweek
            """
        );
    }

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
                        AND created_at > COALESCE((SELECT created_at FROM last_ok), '-infinity')) AS failed_since_last_sign_in,
                   (SELECT count(*)::int FROM user_sessions
                      WHERE user_id = @userId AND revoked_at IS NULL AND expires_at > now()) AS active_sessions,
                   (SELECT max(created_at) FROM account_activity
                      WHERE user_id = @userId AND activity_type IN ('PASSWORD_CHANGED', 'PASSWORD_RESET')) AS password_changed_at
            """,
            new { userId }
        );
    }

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

    // ---------- Helpers ----------

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string EscapeLike(string s) => s.Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_");

    private static string Sha256(string value) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
}
