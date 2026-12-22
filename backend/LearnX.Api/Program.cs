using LearnX.Api.Modules.Dashboard;
using System.Threading.RateLimiting;
using Dapper;
using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Ai;
using LearnX.Api.Common.Config;
using LearnX.Api.Common.Database;
using LearnX.Api.Common.Email;
using LearnX.Api.Common.Engagement;
using LearnX.Api.Common.Events;
using LearnX.Api.Common.Files;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using LearnX.Api.Modules.Analytics;
using LearnX.Api.Modules.Assessment;
using LearnX.Api.Modules.Courses;
using LearnX.Api.Modules.Engagement;
using LearnX.Api.Modules.Identity;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;
if (builder.Environment.IsDevelopment())
    builder.AddDotEnv(); // local `dotnet run` reads the repo's .env

// ---------- Database ----------
// snake_case columns (full_name) map to C# properties (FullName).
DefaultTypeMap.MatchNamesWithUnderscores = true;

var connectionString = config.GetConnectionString("Default")
    ?? new NpgsqlConnectionStringBuilder
    {
        Host = config["DB_HOST"] ?? "localhost",
        Port = int.Parse(config["DB_PORT"] ?? "5432"),
        Database = config["DB_NAME"] ?? "learnx",
        Username = config["DB_USER"] ?? "learnx",
        Password = config["DB_PASSWORD"],
    }.ConnectionString;
builder.Services.AddSingleton(NpgsqlDataSource.Create(connectionString));

// ---------- Shared services (every module can inject these) ----------
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<IActivityLogger, ActivityLogger>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();
builder.Services.AddScoped<CourseAccess>();
builder.Services.AddSingleton<IFileStorage, LocalFileStorage>(); // uploads (FILE_STORAGE_PATH)
builder.Services.AddLearnXAi(config); // IAiService: Gemini, or the mock when no key
builder.Services.AddScoped<ResultsReleasedPublisher>(); // M3 → M4/M5 "results released" event
builder.Services.AddScoped<IEngagementService, EngagementService>(); // M5: XP, streaks, badges (replaced the Phase 1 no-op)
builder.Services.AddScoped<IEnrollmentService, EnrollmentService>(); // M2 (M5 calls it after payment)
builder.Services.AddScoped<ILearningResources, LearningResources>(); // M2 → M4 (empty until M2 step 8)

// Result-release handlers: M4 and M5 add theirs here, e.g. builder.Services.AddScoped<IResultsReleasedHandler, AnalyticsOnResults>();
builder.Services.AddScoped<IResultsReleasedHandler, EngagementOnResults>(); // M5 checks result badges
builder.Services.AddHostedService<ExamReminderService>(); // M5: 24-hour exam reminders

// ---------- Module services (add yours here) ----------
builder.Services.AddScoped<IdentityStore>(); // M1
builder.Services.AddScoped<CourseStore>(); // M2
builder.Services.AddScoped<MaterialIndexer>(); // M2: text extraction for search and AI
builder.Services.AddScoped<CourseSearch>(); // M2: full-text search in course materials (Ask My Course)
builder.Services.AddScoped<AssessmentStore>(); // M3: exams, attempts, marking
builder.Services.AddHostedService<AttemptExpiryService>(); // M3: auto-submits attempts whose time ran out
builder.Services.AddScoped<AnalyticsService>(); // M4: performance, recommendations, study plans
builder.Services.AddScoped<IResultsReleasedHandler, AnalyticsOnResults>(); // M4 refreshes recommendations after results are released

builder.Services.AddScoped<StudentDashboard>();
builder.Services.AddScoped<StudentWeek>();
builder.Services.AddScoped<StudentTodayList>();
builder.Services.AddScoped<LecturerDashboard>();
builder.Services.AddScoped<LecturerTodayList>();
builder.Services.AddScoped<AdminDashboard>();
builder.Services.AddScoped<AdminLiveFeed>();
builder.Services.AddScoped<SystemHealth>();

// ---------- Controllers: errors are always { "error": "..." } ----------
builder
    .Services.AddControllers(options =>
    {
        options.Filters.Add<FileRejectedFilter>(); // bad upload -> 413/415
        options.Filters.Add<AiExceptionFilter>(); // AI limit -> 429, AI down -> 503
    })
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            var errors = context
                .ModelState.Where(e => e.Value?.Errors.Count > 0)
                .ToDictionary(e => e.Key, e => e.Value!.Errors.Select(x => x.ErrorMessage).ToArray());
            var first = errors.Values.SelectMany(x => x).FirstOrDefault(x => x.Length > 0) ?? "Invalid request.";
            return new BadRequestObjectResult(new { error = first, errors });
        };
    });
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// ---------- Authentication: HttpOnly session cookie, checked against the database on every request ----------
builder
    .Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "learnx_session";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest; // Always when served over HTTPS
        options.ExpireTimeSpan = IdentityStore.SessionLifetime;
        options.SlidingExpiration = false;
        options.Events.OnValidatePrincipal = SessionValidator.ValidateAsync;
        // An API answers 401/403 instead of redirecting to a login page.
        options.Events.OnRedirectToLogin = ctx =>
        {
            ctx.Response.StatusCode = 401;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = ctx =>
        {
            ctx.Response.StatusCode = 403;
            return Task.CompletedTask;
        };
    });

// Secure by default: an endpoint WITHOUT [Authorize] still needs a signed-in user.
// Public endpoints must say [AllowAnonymous] on purpose.
builder.Services.AddAuthorization(options =>
    options.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build()
);

if (config["KEYS_PATH"] is { Length: > 0 } keysPath)
    builder
        .Services.AddDataProtection()
        .PersistKeysToFileSystem(new DirectoryInfo(keysPath))
        .SetApplicationName("LearnX");

// ---------- Rate limits (API_CONTRACT.md §1.7). Use [EnableRateLimiting("ai")] / ("upload") on an endpoint ----------
//   auth:   20 a minute per IP   (sign-in, sign-up, password reset: brute-force protection)
//   ai:     10 a minute per user (every endpoint that calls the AI)
//   upload: 20 a minute per user (every file upload)
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = (ctx, _) =>
        new ValueTask(
            ctx.HttpContext.Response.WriteAsJsonAsync(
                new { error = "Too many requests. Please wait a minute.", code = ErrorCodes.RateLimited }
            )
        );
    options.AddPolicy("auth", http => PerMinute(http.Connection.RemoteIpAddress?.ToString() ?? "unknown", 20));
    options.AddPolicy("ai", http => PerMinute("ai:" + UserKey(http), 10));
    options.AddPolicy("upload", http => PerMinute("upload:" + UserKey(http), 20));

    static RateLimitPartition<string> PerMinute(string key, int limit) =>
        RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = limit,
            Window = TimeSpan.FromMinutes(1),
        });
    // Signed-in user id (the limiter runs after authentication), or the IP address as a fallback.
    static string UserKey(HttpContext http) =>
        http.User.Identity?.IsAuthenticated == true
            ? "u" + http.User.GetUserId()
            : "ip" + http.Connection.RemoteIpAddress;
});

// The frontend's nginx forwards the real client IP (used by rate limiting and Account Activity).
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 1;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

var app = builder.Build();

// ---------- Database migrations + first admin ----------
await DbMigrator.MigrateAsync(
    app.Services.GetRequiredService<NpgsqlDataSource>(),
    Path.Combine(AppContext.BaseDirectory, "Sql"),
    app.Logger
);
await DevSeeder.SeedAsync(app.Services, config, app.Logger);
if (config.GetValue<bool>("SEED_DEMO_DATA")) // sample rows from Sql/dev/*.sql (development only)
    await DbMigrator.RunDevScriptsAsync(
        app.Services.GetRequiredService<NpgsqlDataSource>(),
        Path.Combine(AppContext.BaseDirectory, "Sql"),
        app.Logger
    );

// ---------- HTTP pipeline ----------
app.UseForwardedHeaders();

// Safe errors: never send stack traces or database details to the browser.
app.UseExceptionHandler(error =>
    error.Run(async http =>
    {
        http.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await http.Response.WriteAsJsonAsync(new { error = "Something went wrong. Please try again." });
    })
);
app.UseSecurityHeaders();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(); // http://localhost:5296/swagger
}

app.UseSameOriginCheck();
app.UseAuthentication();
app.UseRateLimiter(); // after authentication, so the "ai" and "upload" limits can count per user
app.UseMustChangePasswordGate();
app.UseAuthorization();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" })).AllowAnonymous();
app.MapControllers();

app.Run();
