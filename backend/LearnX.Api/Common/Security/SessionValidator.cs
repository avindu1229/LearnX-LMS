using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

namespace LearnX.Api.Common.Security;

/// <summary>
/// Runs on EVERY authenticated request. It rejects the cookie when the session was revoked
/// (logout, password change) or the account is no longer ACTIVE (suspended, deactivated),
/// so admin actions take effect immediately instead of when the cookie expires.
/// </summary>
public static class SessionValidator
{
    /// <summary>A note on the request: this user must change the password first.</summary>
    public const string MustChangePasswordItem = "MustChangePassword";

    /// <summary>Runs on every request that has a sign-in cookie. A session that was ended is signed out here.</summary>
    public static async Task ValidateAsync(CookieValidatePrincipalContext context)
    {
        var principal = context.Principal;
        if (principal?.Identity?.IsAuthenticated != true)
            return;

        var db = context.HttpContext.RequestServices.GetRequiredService<NpgsqlDataSource>();
        await using var conn = await db.OpenConnectionAsync();
        var row = await conn.QuerySingleOrDefaultAsync<(string Role, string Status, bool HasTemporaryPassword)>(
            """
            SELECT u.role, u.status, u.must_change_password
            FROM user_sessions s JOIN users u ON u.id = s.user_id
            WHERE s.id = @sid AND s.user_id = @uid AND s.revoked_at IS NULL AND s.expires_at > now()
            """,
            new { sid = principal.GetSessionId(), uid = principal.GetUserId() }
        );

        if (row.Role is null || row.Status != AccountStatus.Active || row.Role != principal.GetRole())
        {
            context.RejectPrincipal();
            await context.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return;
        }

        context.HttpContext.Items[MustChangePasswordItem] =
            TemporaryPasswordRule.MustChangeFirst(row.Role, row.HasTemporaryPassword);
    }
}
