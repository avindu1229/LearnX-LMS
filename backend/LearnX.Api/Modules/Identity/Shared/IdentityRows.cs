namespace LearnX.Api.Modules.Identity;

// User data from the database.

public sealed class UserRow
{
    public int Id { get; init; }
    public string FullName { get; init; } = "";
    public string Email { get; init; } = "";
    public string PasswordHash { get; init; } = "";
    public string Role { get; init; } = "";
    public string Status { get; init; } = "";
    public bool MustChangePassword { get; init; }
    public bool IsSuperAdmin { get; init; }
    public int FailedLoginCount { get; init; }
    public DateTime? LockedUntil { get; init; }
    public DateTime CreatedAt { get; init; }
}

/// <summary>A user with the student or lecturer details, as read from the database.</summary>
public sealed class ProfileRow
{
    public int Id { get; init; }
    public string FullName { get; init; } = "";
    public string Email { get; init; } = "";
    public string? Phone { get; init; }
    public string Role { get; init; } = "";
    public string Status { get; init; } = "";
    public DateTime CreatedAt { get; init; }
    public string? StudentNumber { get; init; }
    public string? Institution { get; init; }
    public string? PreferredLanguage { get; init; }
    public string? LecturerNumber { get; init; }
    public string? Department { get; init; }
    public string? Qualification { get; init; }
    public string? QualificationLevel { get; init; }
    public string? Workplace { get; init; }
    public int? YearsExperience { get; init; }
    public string? AboutTeaching { get; init; }
    public string? ProfileLink { get; init; }
    public string? ApprovalStatus { get; init; }
    public string? ReviewReason { get; init; }
    public bool IsSuperAdmin { get; init; }
}

/// <summary>One line of the activity log.</summary>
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

/// <summary>Internal row: the session id is used only to mark "this device" and is never sent to the browser.</summary>
public sealed class SessionRow
{
    public Guid Id { get; init; }
    public DateTime CreatedAt { get; init; }
    public DateTime ExpiresAt { get; init; }
    public string? IpAddress { get; init; }
    public string? UserAgent { get; init; }
}
