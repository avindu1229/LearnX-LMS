namespace LearnX.Api.Modules.Assessment;

/// <summary>Module 3: question bank, exams, marking and results. This list tells ASP.NET which classes it may create for the controllers.</summary>
public static class AssessmentModule
{
    /// <summary>Called once from Program.cs when the app starts.</summary>
    public static void AddAssessmentModule(this IServiceCollection services)
    {
        // Shared
        services.AddScoped<AssessmentStore>();

        // TakeExam
        services.AddScoped<AttemptCloser>();
        services.AddScoped<ExamXp>();
        services.AddScoped<AttemptAccess>();
        services.AddScoped<AttemptStarter>();
        services.AddScoped<AttemptReader>();

        // Exams
        services.AddScoped<ExamAccess>();

        // Questions
        services.AddScoped<QuestionGenerator>();
        services.AddScoped<QuestionStore>();
        services.AddScoped<QuestionSaver>();

        // Marking
        services.AddScoped<LecturerExamAccess>();

        // Background job: closes exams whose time ran out (every minute)
        services.AddHostedService<AttemptExpiryService>();
    }
}
