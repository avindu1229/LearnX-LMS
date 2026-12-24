namespace LearnX.Api.Modules.Assessment;

/// <summary>One exam, as read from the database.</summary>
public sealed class ExamRow
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public string CourseTitle { get; init; } = "";
    public int LecturerId { get; init; }
    public string Title { get; init; } = "";
    public string? Description { get; init; }
    public string? Instructions { get; init; }
    public string ExamType { get; init; } = "";
    public int DurationMinutes { get; init; }
    public int AllowedAttempts { get; init; }
    public bool ShuffleQuestions { get; init; }
    public bool ShuffleOptions { get; init; }
    public bool AllowHandwrittenUpload { get; init; }
    public decimal? PassPercentage { get; init; }
    public DateTime? StartsAt { get; init; }
    public DateTime? EndsAt { get; init; }
    public string Status { get; init; } = "";
    public string? CancelReason { get; init; }
    public int QuestionCount { get; init; }
    public decimal TotalMarks { get; init; }
    public int[] TopicIds { get; init; } = [];
    public DateTime CreatedAt { get; init; }
    public string? Phase => AssessmentRules.Phase(Status, StartsAt, EndsAt, DateTime.UtcNow);
}
