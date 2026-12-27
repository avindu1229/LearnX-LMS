using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Ai;
using LearnX.Api.Common.Email;
using LearnX.Api.Common.Events;
using LearnX.Api.Common.Files;
using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Startup;

/// <summary>Services that every module can use.</summary>
public static class SharedServices
{
    /// <summary>Activity log, notifications, email, file uploads and AI.</summary>
    public static void AddSharedServices(this WebApplicationBuilder builder)
    {
        var services = builder.Services;
        services.AddHttpContextAccessor();
        services.AddScoped<IActivityLogger, ActivityLogger>();
        services.AddScoped<INotificationService, NotificationService>();
        services.AddScoped<NotificationEmails>();
        services.AddScoped<IEmailSender, SmtpEmailSender>();
        services.AddSingleton<EmailQueue>();
        services.AddHostedService<EmailQueueService>(); // sends the waiting emails in the background
        services.AddSingleton<IFileStorage, LocalFileStorage>();
        services.AddLearnXAi(builder.Configuration); // Gemini, or the mock AI when there is no key
        services.AddScoped<ResultsReleasedPublisher>(); // Module 3 tells Modules 4 and 5 about new results
    }
}
