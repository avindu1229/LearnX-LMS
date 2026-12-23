using LearnX.Api.Modules.Identity;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;

namespace LearnX.Api.Startup;

/// <summary>Sign-in with a secure cookie. The session is checked in the database on every request.</summary>
public static class SignInSetup
{
    /// <summary>Sets up the cookie, and closes every endpoint unless it says [AllowAnonymous].</summary>
    public static void AddSignIn(this WebApplicationBuilder builder)
    {
        builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(SetUpCookie);

        // Safe by default: an endpoint without [Authorize] still needs a signed-in user.
        builder.Services.AddAuthorization(options =>
            options.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build()
        );

        // Keeps the cookie keys in a folder, so users stay signed in after a restart.
        if (builder.Configuration["KEYS_PATH"] is { Length: > 0 } folder)
            builder
                .Services.AddDataProtection()
                .PersistKeysToFileSystem(new DirectoryInfo(folder))
                .SetApplicationName("LearnX");
    }

    /// <summary>JavaScript cannot read the cookie (HttpOnly), and other websites cannot use it (SameSite).</summary>
    private static void SetUpCookie(CookieAuthenticationOptions options)
    {
        options.Cookie.Name = "learnx_session";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest; // always secure on HTTPS
        options.ExpireTimeSpan = SessionStore.SessionLifetime;
        options.SlidingExpiration = false;
        options.Events.OnValidatePrincipal = SessionValidator.ValidateAsync;

        // An API answers 401 or 403. It does not send the user to another page.
        options.Events.OnRedirectToLogin = context => Answer(context, StatusCodes.Status401Unauthorized);
        options.Events.OnRedirectToAccessDenied = context => Answer(context, StatusCodes.Status403Forbidden);
    }

    /// <summary>Answers with only a status code.</summary>
    private static Task Answer(RedirectContext<CookieAuthenticationOptions> context, int status)
    {
        context.Response.StatusCode = status;
        return Task.CompletedTask;
    }
}
