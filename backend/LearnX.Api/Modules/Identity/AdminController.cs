using System.ComponentModel.DataAnnotations;
using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LearnX.Api.Modules.Identity;

public sealed record CreateLecturerRequest(
    [Required, StringLength(100, MinimumLength = 2)] string FullName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [
        Required,
        StringLength(30, MinimumLength = 3),
        RegularExpression(
            "^[A-Za-z0-9/_-]+$",
            ErrorMessage = "Lecturer number may contain letters, numbers, / _ and - only."
        )
    ]
        string LecturerNumber,
    [Required, StringLength(150, MinimumLength = 2)] string Department,
    [StringLength(200)] string? Qualification,
    [Required, StrongPassword] string TemporaryPassword
);

/// <summary>Module 1: admin-only user management, lecturer accounts, account status and security activity.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Admin)]
public sealed class AdminController(IdentityStore store, IActivityLogger activity) : ControllerBase
{
    // Allowed account-status changes. Anything else is rejected (spec edge case: invalid transition).
    private static readonly Dictionary<string, string[]> Transitions = new()
    {
        [AccountStatus.Active] = [AccountStatus.Suspended, AccountStatus.Deactivated],
        [AccountStatus.Suspended] = [AccountStatus.Active, AccountStatus.Deactivated],
        [AccountStatus.Deactivated] = [AccountStatus.Active],
        [AccountStatus.Pending] = [], // use approve / reject instead
    };

    [HttpGet("stats")]
    public async Task<AdminStats> Stats() => await store.GetStatsAsync();

    /// <summary>System health for the admin dashboard. Shows counts and settings only, never secrets.</summary>
    [HttpGet("health")]
    public async Task<IActionResult> Health(
        [FromServices] Npgsql.NpgsqlDataSource db,
        [FromServices] IConfiguration config
    )
    {
        var watch = System.Diagnostics.Stopwatch.StartNew();
        string database = "OK";
        int migrations = 0,
            sessions = 0;
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            migrations = await Dapper.SqlMapper.ExecuteScalarAsync<int>(
                conn, "SELECT count(*)::int FROM schema_migrations"
            );
            sessions = await Dapper.SqlMapper.ExecuteScalarAsync<int>(
                conn,
                "SELECT count(*)::int FROM user_sessions WHERE revoked_at IS NULL AND expires_at > now()"
            );
        }
        catch (Exception)
        {
            database = "ERROR";
        }
        return Ok(
            new
            {
                database,
                databaseLatencyMs = (int)watch.ElapsedMilliseconds,
                migrationsApplied = migrations,
                activeSessions = sessions,
                emailConfigured = !string.IsNullOrWhiteSpace(config["SMTP_HOST"]),
                serverTime = DateTime.UtcNow,
            }
        );
    }

    [HttpGet("users")]
    public async Task<IActionResult> Users(
        [FromQuery] string? search,
        [FromQuery] string? role,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20
    )
    {
        if (search is { Length: > 100 })
            return this.Error(400, "Search text is too long.");
        role = role is Roles.Student or Roles.Lecturer or Roles.Admin ? role : null;
        status = status
            is AccountStatus.Pending
                or AccountStatus.Active
                or AccountStatus.Suspended
                or AccountStatus.Deactivated
            ? status
            : null;
        return Ok(await store.SearchUsersAsync(search, role, status, Math.Max(page, 1), Math.Clamp(pageSize, 1, 100)));
    }

    [HttpGet("users/{id:int}")]
    public async Task<IActionResult> GetUser(int id)
    {
        var profile = await store.GetProfileAsync(id);
        if (profile is null)
            return NotFound();
        var recent = await store.GetActivityAsync(id, null, 1, 10);
        return Ok(new { profile, recentActivity = recent.Items });
    }

    /// <summary>
    /// The admin creates a lecturer account and gives the lecturer the email and temporary password.
    /// The lecturer must change that password at first sign-in.
    /// </summary>
    [HttpPost("lecturers")]
    public async Task<IActionResult> CreateLecturer(CreateLecturerRequest request)
    {
        if (await store.EmailExistsAsync(request.Email))
            return this.Error(409, "This email is already registered.");
        if (await store.LecturerNumberExistsAsync(request.LecturerNumber))
            return this.Error(409, "This lecturer number is already registered.");

        var adminId = User.GetUserId();
        var id = await store.CreateLecturerAsync(
            request.FullName,
            request.Email,
            request.TemporaryPassword,
            request.LecturerNumber,
            request.Department,
            request.Qualification,
            AccountStatus.Active,
            mustChangePassword: true,
            approvedBy: adminId
        );
        if (id is null)
            return this.Error(409, "This email or lecturer number is already registered.");

        await activity.LogAsync(id, ActivityTypes.AccountCreated, "Lecturer account created by admin", adminId);
        return StatusCode(201, await store.GetProfileAsync(id.Value));
    }

    [HttpGet("lecturers/pending")]
    public async Task<IActionResult> PendingLecturers() => Ok(await store.GetPendingLecturersAsync());

    [HttpPost("lecturers/{id:int}/approve")]
    public Task<IActionResult> Approve(int id, ReviewLecturerRequest request) => Review(id, true, request.Reason);

    [HttpPost("lecturers/{id:int}/reject")]
    public Task<IActionResult> Reject(int id, ReviewLecturerRequest request) => Review(id, false, request.Reason);

    private async Task<IActionResult> Review(int id, bool approve, string? reason)
    {
        var profile = await store.GetProfileAsync(id);
        if (profile is null || profile.Role != Roles.Lecturer)
            return NotFound();
        if (profile.ApprovalStatus != "PENDING")
            return this.Error(409, "This application was already reviewed.");

        var adminId = User.GetUserId();
        await store.ReviewLecturerAsync(id, approve, adminId);
        await activity.LogAsync(
            id,
            approve ? ActivityTypes.LecturerApproved : ActivityTypes.LecturerRejected,
            reason,
            adminId
        );
        return Ok(await store.GetProfileAsync(id));
    }

    [HttpPost("users/{id:int}/status")]
    public async Task<IActionResult> ChangeStatus(int id, ChangeStatusRequest request)
    {
        var adminId = User.GetUserId();
        if (id == adminId)
            return this.Error(400, "You cannot change the status of your own account.");

        var user = await store.FindByIdAsync(id);
        if (user is null)
            return NotFound();
        if (!Transitions[user.Status].Contains(request.Status))
            return this.Error(409, $"An account that is {user.Status} cannot be changed to {request.Status}.");

        await store.SetStatusAsync(id, request.Status);
        if (request.Status != AccountStatus.Active)
            await store.RevokeAllSessionsAsync(id);

        var description =
            $"{user.Status} → {request.Status}"
            + (string.IsNullOrWhiteSpace(request.Reason) ? "" : $": {request.Reason.Trim()}");
        await activity.LogAsync(id, ActivityTypes.StatusChanged, description, adminId);
        return Ok(await store.GetProfileAsync(id));
    }

    /// <summary>Security activity for the whole platform (admin only).</summary>
    [HttpGet("activity")]
    public async Task<IActionResult> Activity(
        [FromQuery] int? userId,
        [FromQuery] string? type,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 30
    ) =>
        Ok(
            await store.GetActivityAsync(
                userId,
                string.IsNullOrWhiteSpace(type) ? null : type,
                Math.Max(page, 1),
                Math.Clamp(pageSize, 1, 100)
            )
        );
}
