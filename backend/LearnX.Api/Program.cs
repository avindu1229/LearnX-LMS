using LearnX.Api.Database;
using LearnX.Api.Modules.Admin;
using LearnX.Api.Modules.Auth;
using LearnX.Api.Modules.Student;
using LearnX.Api.Modules.Teacher;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

// Database
var connectionString = builder.Configuration.GetConnectionString("Default");
if (string.IsNullOrWhiteSpace(connectionString))
{
    connectionString = new NpgsqlConnectionStringBuilder
    {
        Host = builder.Configuration["DB_HOST"] ?? "localhost",
        Database = builder.Configuration["DB_NAME"] ?? "learnx",
        Username = builder.Configuration["DB_USER"] ?? "learnx",
        Password = builder.Configuration["DB_PASSWORD"],
    }.ConnectionString;
}
builder.Services.AddSingleton(NpgsqlDataSource.Create(connectionString));
builder.Services.AddSingleton<UserRepository>();
builder.Services.AddSingleton<DbMigrator>();
builder.Services.AddSingleton<AdminRepository>();
builder.Services.AddSingleton<TeacherRepository>();
builder.Services.AddSingleton<StudentRepository>();
builder.Services.AddSingleton<SeedService>();
builder.Services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();

// Cookie sign-in. The browser cannot read the cookie from JavaScript.
builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "learnx_session";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        options.ExpireTimeSpan = TimeSpan.FromHours(8);
        // An API should answer with a status code, not redirect to a login page.
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    });
// Secure by default: every endpoint needs a signed-in user unless it says [AllowAnonymous].
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

// Keep cookie encryption keys between restarts when a folder is configured.
var keysPath = builder.Configuration["KEYS_PATH"];
if (!string.IsNullOrWhiteSpace(keysPath))
{
    builder.Services.AddDataProtection().PersistKeysToFileSystem(new DirectoryInfo(keysPath));
}

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Create or upgrade the tables, then the first admin account.
await app.Services.GetRequiredService<DbMigrator>().RunAsync();
var seed = app.Services.GetRequiredService<SeedService>();
await seed.EnsureAdminAsync(app.Configuration["ADMIN_EMAIL"], app.Configuration["ADMIN_PASSWORD"]);

// Demo accounts for manual testing. Development only, and only when switched on.
if (app.Environment.IsDevelopment() && app.Configuration["SEED_DEMO_DATA"] == "true")
{
    var demoPassword = app.Configuration["DEMO_PASSWORD"];
    if (string.IsNullOrWhiteSpace(demoPassword))
    {
        throw new InvalidOperationException("Set DEMO_PASSWORD when SEED_DEMO_DATA is true.");
    }
    await seed.EnsureDemoDataAsync(demoPassword);
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
