// The app starts here. First we register everything the app needs, then we build it, then we say
// in which order every request is handled. The details are in the Startup folder and in each module.
using LearnX.Api.Common.Config;
using LearnX.Api.Modules.Analytics;
using LearnX.Api.Modules.Assessment;
using LearnX.Api.Modules.Courses;
using LearnX.Api.Modules.Dashboard;
using LearnX.Api.Modules.Engagement;
using LearnX.Api.Modules.Identity;
using LearnX.Api.Startup;

var builder = WebApplication.CreateBuilder(args);
if (builder.Environment.IsDevelopment())
    builder.AddDotEnv(); // "dotnet run" on your own computer reads the .env file

// 1. Shared parts
builder.AddDatabase();
builder.AddSharedServices();
builder.AddControllersWithErrors();
builder.AddSignIn();
builder.AddRequestLimits();

// 2. One line for each module
builder.Services.AddIdentityModule(); // Module 1
builder.Services.AddCoursesModule(); // Module 2
builder.Services.AddAssessmentModule(); // Module 3
builder.Services.AddAnalyticsModule(); // Module 4
builder.Services.AddEngagementModule(); // Module 5
builder.Services.AddDashboardModule();

var app = builder.Build();

// 3. Create or update the database tables, and the first admin
await app.PrepareDatabaseAsync();

// 4. The steps of every request. The order is important.
app.UseForwardedHeaders();
app.UseSafeErrors();
app.UseSecurityHeaders();
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(); // http://localhost:5296/swagger
}
app.UseSameOriginCheck();
app.UseAuthentication(); // who is this?
app.UseRateLimiter(); // after sign-in, so the AI and upload limits can count per user
app.UseMustChangePasswordGate();
app.UseAuthorization(); // is this user allowed?

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" })).AllowAnonymous();
app.MapControllers();

app.Run();
