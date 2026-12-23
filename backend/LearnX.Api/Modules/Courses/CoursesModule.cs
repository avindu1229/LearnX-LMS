namespace LearnX.Api.Modules.Courses;

/// <summary>Module 2: subjects, courses, materials and the AI features. This list tells ASP.NET which classes it may create for the controllers.</summary>
public static class CoursesModule
{
    /// <summary>Called once from Program.cs when the app starts.</summary>
    public static void AddCoursesModule(this IServiceCollection services)
    {
        // Courses
        services.AddScoped<CourseStore>();
        services.AddScoped<CourseCreator>();
        services.AddScoped<LecturerOptionsStore>();
        services.AddScoped<CourseStudentStore>();
        services.AddScoped<CourseDetailBuilder>();
        services.AddScoped<CourseOverviewStore>();

        // LearningPath
        services.AddScoped<LearningPathStore>();

        // Subjects
        services.AddScoped<SubjectStore>();

        // Topics
        services.AddScoped<TopicStore>();

        // Packages
        services.AddScoped<PackageStore>();

        // Months
        services.AddScoped<ClassAccess>();
        services.AddScoped<MonthStore>();
        services.AddScoped<LessonsReader>();

        // LiveClasses
        services.AddScoped<LiveClassStore>();
        services.AddScoped<LiveClassSaver>();

        // Materials
        services.AddScoped<MaterialAccess>();
        services.AddScoped<MaterialStore>();
        services.AddScoped<MaterialSaver>();
        services.AddScoped<MaterialIndexer>();

        // AiTutor
        services.AddScoped<ConversationStore>();
        services.AddScoped<CourseAnswerService>();
        services.AddScoped<StudentLessons>();
        services.AddScoped<TutorAnswerService>();

        // Summaries
        services.AddScoped<SummaryStore>();

        // Search
        services.AddScoped<CourseSearch>();
        services.AddScoped<MaterialTextReader>();

        // Practice
        services.AddScoped<PracticeStore>();
        services.AddScoped<PracticeSaver>();
        services.AddScoped<PracticeGenerator>();

        // Flashcards
        services.AddScoped<FlashcardAccess>();
        services.AddScoped<ReviewStore>();
        services.AddScoped<FlashcardStore>();
        services.AddScoped<FlashcardSaver>();
        services.AddScoped<FlashcardGenerator>();

        // Shared with other modules
        services.AddScoped<CourseAccess>();
        services.AddScoped<TopicAccess>();
        services.AddScoped<MonthNotifier>();
        services.AddScoped<IMonthAccessService, MonthAccessService>();
        services.AddScoped<IEnrollmentService, EnrollmentService>();
        services.AddScoped<ILearningResources, LearningResources>();
    }
}
