namespace LearnX.Api.Common.Activity;

/// <summary>Event names for Account Activity. Add new ones here so the UI can show them nicely.</summary>
public static class ActivityTypes
{
    public const string AccountCreated = "ACCOUNT_CREATED";
    public const string LoginSuccess = "LOGIN_SUCCESS";
    public const string LoginFailed = "LOGIN_FAILED";
    public const string LoginBlocked = "LOGIN_BLOCKED";
    public const string Logout = "LOGOUT";
    public const string PasswordChanged = "PASSWORD_CHANGED";
    public const string PasswordResetRequested = "PASSWORD_RESET_REQUESTED";
    public const string PasswordReset = "PASSWORD_RESET";
    public const string ProfileUpdated = "PROFILE_UPDATED";
    public const string StatusChanged = "STATUS_CHANGED";
    public const string LecturerApproved = "LECTURER_APPROVED";
    public const string LecturerRejected = "LECTURER_REJECTED";
}

/// <summary>Writes security events (sign-in, password change ...) to the activity log.</summary>
public interface IActivityLogger
{
    /// <summary>
    /// Records a security/account event. NEVER put passwords, tokens, API keys or
    /// other secrets in <paramref name="description"/>.
    /// </summary>
    /// <param name="userId">The account the event is about (null if unknown).</param>
    /// <param name="actorId">Who did it, when that is someone else (e.g. the admin).</param>
    Task LogAsync(int? userId, string activityType, string? description = null, int? actorId = null);
}

/// <summary>Saves the events in the activity_logs table.</summary>
public sealed class ActivityLogger(NpgsqlDataSource db, IHttpContextAccessor http) : IActivityLogger
{
    /// <summary>Saves one event.</summary>
    public async Task LogAsync(int? userId, string activityType, string? description = null, int? actorId = null)
    {
        var ctx = http.HttpContext;
        var agent = ctx?.Request.Headers.UserAgent.ToString();
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            INSERT INTO account_activity (user_id, activity_type, description, actor_id, ip_address, user_agent)
            VALUES (@userId, @activityType, @description, @actorId, @ip, @agent)
            """,
            new
            {
                userId,
                activityType,
                description = description is { Length: > 300 } ? description[..300] : description,
                actorId,
                ip = ctx?.Connection.RemoteIpAddress?.ToString(),
                agent = agent is { Length: > 300 } ? agent[..300] : agent,
            }
        );
    }
}
