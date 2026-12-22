namespace LearnX.Api.Modules.Identity;

/// <summary>Module 1: accounts, sign-in and profiles. This list tells ASP.NET which classes it may create for the controllers.</summary>
public static class IdentityModule
{
    /// <summary>Called once from Program.cs when the app starts.</summary>
    public static void AddIdentityModule(this IServiceCollection services)
    {
        // Shared
        services.AddScoped<UserStore>();
        services.AddScoped<AccountCreator>();
        services.AddScoped<LecturerCreator>();
        services.AddScoped<AdminCreator>();
        services.AddScoped<IdentityEmails>();

        // SignIn
        services.AddScoped<SessionStore>();
        services.AddScoped<PasswordStore>();

        // Admin
        services.AddScoped<UserSearchStore>();
        services.AddScoped<AccountReviewStore>();

        // Profile
        services.AddScoped<SecurityStore>();
    }
}
