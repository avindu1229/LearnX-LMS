namespace LearnX.Api.Modules.Assessment;

// Question bank rows from the database.

public sealed class QuestionRow
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public int TopicId { get; init; }
    public string TopicName { get; init; } = "";
    public string QuestionType { get; init; } = "";
    public string Difficulty { get; init; } = "";
    public decimal Marks { get; init; }
    public string Language { get; init; } = "";
    public string QuestionText { get; init; } = "";
    public string? CorrectAnswer { get; init; }
    public string? AcceptedAnswers { get; init; }
    public string? ModelAnswer { get; init; }
    public string? Explanation { get; init; }
    public string Status { get; init; } = "";
    public string Source { get; init; } = "";
    public string? RejectReason { get; init; }
    public int Version { get; init; }
    public int UsedInExams { get; init; }
    public int CreatedById { get; init; }
    public string CreatedByName { get; init; } = "";
    public DateTime CreatedAt { get; init; }
    public DateTime UpdatedAt { get; init; }
}

/// <summary>One answer option, as read from the database.</summary>
public sealed class OptionRow
{
    public int Id { get; init; }
    public int QuestionId { get; init; }
    public string OptionText { get; init; } = "";
    public bool IsCorrect { get; init; }
    public int OrderNo { get; init; }
}
