using LearnX.Api.Common.Events;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Module 4: progress, recommendations, study plans and class insights. This list tells ASP.NET which classes it may create for the controllers.</summary>
public static class AnalyticsModule
{
    /// <summary>Called once from Program.cs when the app starts.</summary>
    public static void AddAnalyticsModule(this IServiceCollection services)
    {
        // Shared
        services.AddScoped<AnalyticsService>();
        services.AddScoped<StudentContext>();

        // Student
        services.AddScoped<StudentMarks>();
        services.AddScoped<WaitingExams>();

        // Recommendations
        services.AddScoped<RecommendationSync>();
        services.AddScoped<RecommendationReader>();
        services.AddScoped<IResultsReleasedHandler, AnalyticsOnResults>();

        // StudyPlan
        services.AddScoped<StudyPlanTopics>();

        // Question bank and challenges
        services.AddScoped<QuestionBankReader>();
        services.AddScoped<ChallengeStore>();

        // Assistant
        services.AddScoped<StudentFacts>();

        // Lecturer
        services.AddScoped<ClassTopicReader>();
    }
}
