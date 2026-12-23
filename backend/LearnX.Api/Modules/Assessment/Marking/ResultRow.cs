namespace LearnX.Api.Modules.Assessment;

/// <summary>One result, as read from the database.</summary>
public sealed class ResultRow
{
    public int Id { get; init; }
    public int AttemptId { get; init; }
    public decimal Score { get; init; }
    public decimal TotalMarks { get; init; }
    public decimal Percentage { get; init; }
    public int ObjectiveCorrect { get; init; }
    public int ObjectiveIncorrect { get; init; }
    public string Status { get; init; } = "";
    public string? OverallFeedback { get; init; }
    public DateTime? ReleasedAt { get; init; }
}
