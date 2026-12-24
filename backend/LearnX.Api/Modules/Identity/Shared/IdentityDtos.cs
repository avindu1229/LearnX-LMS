namespace LearnX.Api.Modules.Identity;

// User data that we send to the browser.

public sealed record UserDto(
    int Id, string FullName, string Email, string Role, string Status, bool MustChangePassword,
    bool HasTemporaryPassword, bool IsSuperAdmin
);

/// <summary>The numbers on the admin's user page.</summary>
public sealed record AdminStats(
    int Students, int Lecturers, int Admins, int PendingLecturers, int Suspended, int Deactivated,
    int Courses, int LoginsToday, int FailedLoginsToday, int ActiveSessions, int NewUsersThisWeek
);

/// <summary>What the security part of the profile page shows.</summary>
public sealed class SecuritySummary
{
    public DateTime? LastSignInAt { get; init; }
    public string? LastSignInIp { get; init; }
    public int FailedSinceLastSignIn { get; init; }
    public int ActiveSessions { get; init; }
    public DateTime? PasswordChangedAt { get; init; }
}

/// <summary>One device where the user is signed in.</summary>
public sealed record SessionDto(
    DateTime CreatedAt, DateTime ExpiresAt, string? IpAddress, string Device, bool IsCurrent
);
