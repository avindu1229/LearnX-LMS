using System.ComponentModel.DataAnnotations;
using LearnX.Api.Common.Security;

namespace LearnX.Api.Modules.Identity;

// ---------- Database rows (Dapper maps snake_case columns to these properties) ----------

public sealed class UserRow
{
    public int Id { get; init; }
    public string FullName { get; init; } = "";
    public string Email { get; init; } = "";
    public string PasswordHash { get; init; } = "";
    public string Role { get; init; } = "";
    public string Status { get; init; } = "";
    public bool MustChangePassword { get; init; }
    public int FailedLoginCount { get; init; }
    public DateTime? LockedUntil { get; init; }
    public DateTime CreatedAt { get; init; }
}

public sealed class ProfileRow
{
    public int Id { get; init; }
    public string FullName { get; init; } = "";
    public string Email { get; init; } = "";
    public string Role { get; init; } = "";
    public string Status { get; init; } = "";
    public DateTime CreatedAt { get; init; }
    public string? StudentNumber { get; init; }
    public string? Institution { get; init; }
    public string? PreferredLanguage { get; init; }
    public string? LecturerNumber { get; init; }
    public string? Department { get; init; }
    public string? Qualification { get; init; }
    public string? ApprovalStatus { get; init; }
}

public sealed class ActivityRow
{
    public long Id { get; init; }
    public int? UserId { get; init; }
    public string? UserName { get; init; }
    public string ActivityType { get; init; } = "";
    public string? Description { get; init; }
    public string? ActorName { get; init; }
    public string? IpAddress { get; init; }
    public string? UserAgent { get; init; }
    public DateTime CreatedAt { get; init; }
}

// ---------- Responses ----------

public sealed record UserDto(
    int Id, string FullName, string Email, string Role, string Status, bool MustChangePassword
);

public sealed record AdminStats(
    int Students, int Lecturers, int Admins, int PendingLecturers, int Suspended, int Deactivated,
    int Courses, int LoginsToday, int FailedLoginsToday, int ActiveSessions, int NewUsersThisWeek
);

public sealed class SecuritySummary
{
    public DateTime? LastSignInAt { get; init; }
    public string? LastSignInIp { get; init; }
    public int FailedSinceLastSignIn { get; init; }
    public int ActiveSessions { get; init; }
    public DateTime? PasswordChangedAt { get; init; }
}

/// <summary>Internal row: the session id is used only to mark "this device" and is never sent to the browser.</summary>
public sealed class SessionRow
{
    public Guid Id { get; init; }
    public DateTime CreatedAt { get; init; }
    public DateTime ExpiresAt { get; init; }
    public string? IpAddress { get; init; }
    public string? UserAgent { get; init; }
}

public sealed record SessionDto(
    DateTime CreatedAt, DateTime ExpiresAt, string? IpAddress, string Device, bool IsCurrent
);

// ---------- Requests (validated automatically by [ApiController]) ----------

public sealed record LoginRequest(
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(200)] string Password
);

/// <summary>Student sign-up. The student number is created by the system (see 101_student_number_auto.sql).</summary>
public sealed record RegisterStudentRequest(
    [Required, StringLength(100, MinimumLength = 2)] string FullName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [StringLength(150)] string? Institution,
    [Required, StrongPassword] string Password,
    [RegularExpression("^(EN|SI|BI)$", ErrorMessage = "Language must be EN, SI or BI.")]
        string? PreferredLanguage = null
);

public sealed record RegisterLecturerRequest(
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
    [Required, StrongPassword] string Password
);

public sealed record ChangePasswordRequest(
    [Required, StringLength(200)] string CurrentPassword,
    [Required, StrongPassword] string NewPassword
);

public sealed record ForgotPasswordRequest([Required, EmailAddress, StringLength(254)] string Email);

public sealed record ResetPasswordRequest(
    [Required, StringLength(100)] string Token,
    [Required, StrongPassword] string NewPassword
);

/// <summary>Only these fields can be edited by the user. Role, status and approval are not here on purpose.</summary>
public sealed record UpdateProfileRequest(
    [Required, StringLength(100, MinimumLength = 2)] string FullName,
    [StringLength(150)] string? Institution,
    [StringLength(150)] string? Department,
    [StringLength(200)] string? Qualification,
    [RegularExpression("^(EN|SI|BI)$", ErrorMessage = "Language must be EN, SI or BI.")]
        string? PreferredLanguage = null
);

public sealed record ChangeStatusRequest(
    [Required, RegularExpression("^(ACTIVE|SUSPENDED|DEACTIVATED)$")] string Status,
    [StringLength(300)] string? Reason
);

public sealed record ReviewLecturerRequest([StringLength(300)] string? Reason);
