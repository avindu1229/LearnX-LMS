using LearnX.Api.Modules.Identity;

namespace LearnX.Api.Common.Database;

/// <summary>Makes sure there is a super admin, so that somebody can create the other admins.</summary>
public static class FirstAdmin
{
    /// <summary>
    /// Creates the admin from ADMIN_EMAIL and ADMIN_PASSWORD (.env) if that account is missing,
    /// and makes it a super admin. An existing password is never changed.
    /// </summary>
    public static async Task CreateAsync(AdminCreator admins, IConfiguration config, ILogger logger)
    {
        var email = config["ADMIN_EMAIL"];
        var password = config["ADMIN_PASSWORD"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrEmpty(password))
        {
            logger.LogWarning("ADMIN_EMAIL / ADMIN_PASSWORD are not set, so no admin account was created.");
            return;
        }

        if (!PasswordPolicy.IsValid(password))
            logger.LogWarning("ADMIN_PASSWORD is too weak. {Rule}", PasswordPolicy.Message);
        else
        {
            var name = config["ADMIN_NAME"] ?? "System Administrator";
            var newId = await admins.CreateFirstAdminIfMissingAsync(name, email, password);
            if (newId is not null)
                logger.LogInformation("Created the admin account from ADMIN_EMAIL.");
        }

        await admins.MakeSuperAdminAsync(email);
    }
}
