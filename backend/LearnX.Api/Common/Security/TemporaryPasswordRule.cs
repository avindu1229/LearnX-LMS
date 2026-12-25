namespace LearnX.Api.Common.Security;

/// <summary>Who must replace the password that an admin gave them before they can work.</summary>
public static class TemporaryPasswordRule
{
    /// <summary>
    /// A new admin must pick an own password first. A lecturer may start at once, and only sees a reminder.
    /// </summary>
    public static bool MustChangeFirst(string role, bool hasTemporaryPassword) =>
        hasTemporaryPassword && role != Roles.Lecturer;
}
