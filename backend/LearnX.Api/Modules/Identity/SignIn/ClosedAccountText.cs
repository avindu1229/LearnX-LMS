namespace LearnX.Api.Modules.Identity;

/// <summary>The message a user gets when the password is right but the account cannot be used.</summary>
public static class ClosedAccountText
{
    /// <summary>Picks the message for this account.</summary>
    public static string For(ProfileRow account)
    {
        if (account.ApprovalStatus == ApprovalStatus.Rejected && account.Status == AccountStatus.Deactivated)
            return RejectedText(account.ReviewReason);

        return account.Status switch
        {
            AccountStatus.Pending => "Your account is waiting for admin approval.",
            AccountStatus.Suspended => "Your account is suspended. Please contact the administrator.",
            _ => "Your account is deactivated. Please contact the administrator.",
        };
    }

    /// <summary>Tells a rejected lecturer the reason, when there is one.</summary>
    private static string RejectedText(string? reason) =>
        string.IsNullOrWhiteSpace(reason)
            ? "Your lecturer application was not approved."
            : $"Your lecturer application was not approved. Reason: {reason}";
}
