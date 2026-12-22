using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;

namespace LearnX.Api.Startup;

/// <summary>
/// Limits how many requests one person can send in a minute. Use it with [EnableRateLimiting("ai")]:
/// auth = 20 per IP address (stops password guessing), ai = 10 per user, upload = 20 per user.
/// </summary>
public static class RequestLimits
{
    /// <summary>Sets up the three limits and reads the real IP address behind nginx.</summary>
    public static void AddRequestLimits(this WebApplicationBuilder builder)
    {
        builder.Services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = (context, _) => new ValueTask(TellToWait(context.HttpContext));
            options.AddPolicy("auth", http => PerMinute(IpAddress(http) ?? "unknown", 20));
            options.AddPolicy("ai", http => PerMinute("ai:" + UserKey(http), 10));
            options.AddPolicy("upload", http => PerMinute("upload:" + UserKey(http), 20));
        });

        // nginx in front of the API sends the real IP address in a header.
        builder.Services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            options.ForwardLimit = 1;
            options.KnownIPNetworks.Clear();
            options.KnownProxies.Clear();
        });
    }

    /// <summary>The answer when somebody sends too many requests.</summary>
    private static Task TellToWait(HttpContext http) =>
        http.Response.WriteAsJsonAsync(
            new { error = "Too many requests. Please wait a minute.", code = ErrorCodes.RateLimited }
        );

    /// <summary>Counts requests with the same key and starts again every minute.</summary>
    private static RateLimitPartition<string> PerMinute(string key, int limit) =>
        RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = limit,
            Window = TimeSpan.FromMinutes(1),
        });

    /// <summary>The signed-in user, or the IP address when nobody is signed in.</summary>
    private static string UserKey(HttpContext http) =>
        http.User.Identity?.IsAuthenticated == true ? "u" + http.User.GetUserId() : "ip" + IpAddress(http);

    /// <summary>The internet address of the person who sent the request.</summary>
    private static string? IpAddress(HttpContext http) => http.Connection.RemoteIpAddress?.ToString();
}
