namespace LearnX.Api.Common.Web;

/// <summary>Extra safety for every request: safe headers and a check that the request came from our own website.</summary>
public static class SecurityMiddleware
{
    /// <summary>Requests that only read data, so they need no origin check.</summary>
    private static readonly string[] SafeMethods = ["GET", "HEAD", "OPTIONS"];

    /// <summary>
    /// CSRF protection for cookie auth: a state-changing request must come from our own site.
    /// Browsers send Origin and Sec-Fetch-Site on POST/PUT/PATCH/DELETE; a forged form on
    /// another site is rejected. Tools such as curl and Swagger are not affected.
    /// </summary>
    public static IApplicationBuilder UseSameOriginCheck(this IApplicationBuilder app) =>
        app.Use(
            async (http, next) =>
            {
                if (!SafeMethods.Contains(http.Request.Method))
                {
                    var fetchSite = http.Request.Headers["Sec-Fetch-Site"].ToString();
                    var origin = http.Request.Headers.Origin.ToString();
                    var crossSite =
                        fetchSite is "cross-site" or "same-site"
                        || (
                            origin.Length > 0
                            && !(
                                Uri.TryCreate(origin, UriKind.Absolute, out var uri)
                                && string.Equals(
                                    uri.Authority, http.Request.Host.Value,
                                    StringComparison.OrdinalIgnoreCase
                                )
                            )
                        );
                    if (crossSite)
                    {
                        http.Response.StatusCode = StatusCodes.Status403Forbidden;
                        await http.Response.WriteAsJsonAsync(new { error = "Cross-site request blocked." });
                        return;
                    }
                }
                await next();
            }
        );

    /// <summary>
    /// A new admin gets a temporary password (see TemporaryPasswordRule). Until it is changed,
    /// only the endpoints needed to change it (and to sign out) are allowed.
    /// </summary>
    public static IApplicationBuilder UseMustChangePasswordGate(this IApplicationBuilder app) =>
        app.Use(
            async (http, next) =>
            {
                var path = http.Request.Path.Value ?? "";
                var allowed = path.StartsWith("/api/auth/", StringComparison.OrdinalIgnoreCase);
                if (!allowed && http.Items[SessionValidator.MustChangePasswordItem] is true)
                {
                    http.Response.StatusCode = StatusCodes.Status403Forbidden;
                    await http.Response.WriteAsJsonAsync(
                        new
                        {
                            error = "You must change your temporary password first.",
                            code = "password_change_required",
                        }
                    );
                    return;
                }
                await next();
            }
        );

    /// <summary>Adds headers that tell the browser to be strict with our pages.</summary>
    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app) =>
        app.Use(
            async (http, next) =>
            {
                var headers = http.Response.Headers;
                headers.XContentTypeOptions = "nosniff";
                headers.XFrameOptions = "DENY";
                headers["Referrer-Policy"] = "no-referrer";
                if (http.Request.Path.StartsWithSegments("/api"))
                    headers.CacheControl = "no-store";
                await next();
            }
        );
}
