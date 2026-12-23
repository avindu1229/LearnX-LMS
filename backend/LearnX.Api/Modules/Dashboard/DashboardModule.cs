namespace LearnX.Api.Modules.Dashboard;

/// <summary>The three home pages. This list tells ASP.NET which classes it may create.</summary>
public static class DashboardModule
{
    /// <summary>Called once from Program.cs when the app starts.</summary>
    public static void AddDashboardModule(this IServiceCollection services)
    {
        services.AddScoped<StudentDashboard>();
        services.AddScoped<StudentWeek>();
        services.AddScoped<StudentTodayList>();
        services.AddScoped<LecturerDashboard>();
        services.AddScoped<LecturerTodayList>();
        services.AddScoped<AdminDashboard>();
        services.AddScoped<AdminLiveFeed>();
        services.AddScoped<SystemHealth>();
    }
}
