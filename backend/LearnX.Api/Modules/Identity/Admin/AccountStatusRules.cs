namespace LearnX.Api.Modules.Identity;

/// <summary>Who may change an account's status, and which changes are possible.</summary>
public static class AccountStatusRules
{
    /// <summary>From each status, the statuses an admin may pick next.</summary>
    private static readonly Dictionary<string, string[]> NextStatuses = new()
    {
        [AccountStatus.Active] = [AccountStatus.Suspended, AccountStatus.Deactivated],
        [AccountStatus.Suspended] = [AccountStatus.Active, AccountStatus.Deactivated],
        [AccountStatus.Deactivated] = [AccountStatus.Active],
        [AccountStatus.Pending] = [], // use approve / reject instead
    };

    /// <summary>Only a super admin may change another admin's account.</summary>
    public static bool MayChange(string targetRole, bool iAmSuperAdmin) =>
        targetRole != Roles.Admin || iAmSuperAdmin;

    /// <summary>Returns the problem in plain words, or null when the change is fine.</summary>
    public static string? FindProblem(string oldStatus, string newStatus, string? approvalStatus)
    {
        // Only "approve" may open a lecturer account that was never approved.
        var notApproved = approvalStatus is ApprovalStatus.Pending or ApprovalStatus.Rejected;
        if (newStatus == AccountStatus.Active && notApproved)
            return "This lecturer is not approved yet. Use Approve instead.";

        if (!NextStatuses[oldStatus].Contains(newStatus))
            return $"An account that is {oldStatus} cannot be changed to {newStatus}.";
        return null;
    }
}
