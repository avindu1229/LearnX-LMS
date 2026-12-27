using LearnX.Api.Common.Engagement;
using LearnX.Api.Common.Events;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Module 5: notifications, announcements, XP, badges and payments. This list tells ASP.NET which classes it may create for the controllers.</summary>
public static class EngagementModule
{
    /// <summary>Called once from Program.cs when the app starts.</summary>
    public static void AddEngagementModule(this IServiceCollection services)
    {
        // Announcements
        services.AddScoped<AnnouncementStore>();
        services.AddScoped<AnnouncementNotifier>();

        // Achievements
        services.AddScoped<BadgeService>();
        services.AddScoped<IEngagementService, EngagementService>();
        services.AddScoped<IResultsReleasedHandler, EngagementOnResults>();

        // Marketplace
        services.AddScoped<CartReader>();

        // Payments
        services.AddScoped<PaymentSettingsStore>();
        services.AddScoped<PaymentVerifiers>();
        services.AddScoped<PaidMonths>();
        services.AddScoped<PaymentReader>();

        // Background job: reminds students 24 hours before an exam (checks every 15 minutes)
        services.AddHostedService<ExamReminderService>();
    }
}
