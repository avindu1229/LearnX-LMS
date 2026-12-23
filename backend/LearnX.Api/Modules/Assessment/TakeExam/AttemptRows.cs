namespace LearnX.Api.Modules.Assessment;

// One student's try of an exam (an "attempt") and its answers.

public sealed class AttemptRow
{
    public int Id { get; init; }
    public int ExamId { get; init; }
    public int StudentId { get; init; }
    public int AttemptNo { get; init; }
    public DateTime StartedAt { get; init; }
    public DateTime ExpiresAt { get; init; }
    public DateTime? SubmittedAt { get; init; }
    public string Status { get; init; } = "";
    public string QuestionOrder { get; init; } = "[]";
    public string OptionOrder { get; init; } = "{}";
}

/// <summary>One saved answer, as read from the database.</summary>
public sealed class AnswerRow
{
    public int QuestionId { get; init; }
    public string QuestionType { get; init; } = "";
    public string QuestionText { get; init; } = "";
    public string TopicName { get; init; } = "";
    public decimal MaxMarks { get; init; }
    public int? SelectedOptionId { get; init; }
    public string? AnswerText { get; init; }
    public bool Flagged { get; init; }
    public decimal? AutoMarks { get; init; }
    public decimal? MarksAwarded { get; init; }
    public string? Feedback { get; init; }
    public string? CorrectAnswer { get; init; }
    public string? AcceptedAnswers { get; init; }
    public string? ModelAnswer { get; init; }
    public string? Explanation { get; init; }
}
