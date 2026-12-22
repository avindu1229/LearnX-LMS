namespace LearnX.Api.Modules.Identity;

// User data that we send to the browser.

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

public sealed record SessionDto(
    DateTime CreatedAt, DateTime ExpiresAt, string? IpAddress, string Device, bool IsCurrent
);
