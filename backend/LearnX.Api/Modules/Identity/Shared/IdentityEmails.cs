using LearnX.Api.Common.Email;

namespace LearnX.Api.Modules.Identity;

/// <summary>The emails about a lecturer application. Never put a password in an email.</summary>
public sealed class IdentityEmails(IEmailSender email, IConfiguration config)
{
    /// <summary>The address of the sign-in page.</summary>
    private string SignInLink => $"{config["APP_BASE_URL"] ?? "http://localhost:3000"}/login";

    /// <summary>Tells the lecturer that we got the application.</summary>
    public Task SendApplicationReceivedAsync(string to, string name) =>
        email.SendAsync(
            to,
            "We received your LearnX lecturer application",
            $"""
            Hello {name},

            Thank you for applying to teach on LearnX. An admin will check your details.
            We will email you when there is an answer. You can sign in after your application is approved.
            """
        );

    /// <summary>Tells the lecturer that the account is open.</summary>
    public Task SendApprovedAsync(string to, string name) =>
        email.SendAsync(
            to,
            "Your LearnX lecturer account is approved",
            $"""
            Hello {name},

            Your lecturer application was approved. You can sign in now:

            {SignInLink}
            """
        );

    /// <summary>Tells the lecturer why the application was not approved.</summary>
    public Task SendRejectedAsync(string to, string name, string reason) =>
        email.SendAsync(
            to,
            "Your LearnX lecturer application was not approved",
            $"""
            Hello {name},

            Your lecturer application was not approved.

            Reason: {reason}

            If you think this is a mistake, please contact the administrator.
            """
        );
}
