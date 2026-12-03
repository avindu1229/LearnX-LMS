using LearnX.Api;
using LearnX.Api.Data;
using Microsoft.AspNetCore.Authentication.Cookies;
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
builder.Services.AddSingleton<UserStore>();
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
builder.Services.AddAuthorization();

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

// Create the tables and the first admin account.
var store = app.Services.GetRequiredService<UserStore>();
await store.EnsureSchemaAsync();

var adminEmail = app.Configuration["ADMIN_EMAIL"];
var adminPassword = app.Configuration["ADMIN_PASSWORD"];
if (!string.IsNullOrWhiteSpace(adminEmail) && !string.IsNullOrWhiteSpace(adminPassword))
{
    if (adminPassword.Length < 8)
    {
        throw new InvalidOperationException("ADMIN_PASSWORD must be at least 8 characters.");
    }
    if (await store.FindByEmailAsync(adminEmail) is null)
    {
        var hasher = app.Services.GetRequiredService<IPasswordHasher<User>>();
        await store.CreateAsync("Administrator", adminEmail, hasher.HashPassword(null!, adminPassword), Roles.Admin);
    }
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
