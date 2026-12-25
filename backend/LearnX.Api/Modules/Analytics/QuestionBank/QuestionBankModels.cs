using System.ComponentModel.DataAnnotations;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

// The questions of a topic paper: the database row, what the student sees, and the answers.

public sealed class BankQuestion
{
    public int Id { get; init; }
    public string QuestionType { get; init; } = "";
    public string QuestionText { get; init; } = "";
    public string? Options { get; init; }
    public string RightAnswer { get; init; } = "";
    public string? AcceptedAnswers { get; init; }
    public string? Explanation { get; init; }
}

/// <summary>One option to choose.</summary>
public sealed record BankOption(int Id, string Text);

/// <summary>One question as the student sees it. The right answer is not in here.</summary>
public sealed record PaperQuestion(int Id, string Type, string Text, List<BankOption>? Options);

/// <summary>If one answer was right, and what the right answer is.</summary>
public sealed record PaperMark(int QuestionId, bool IsCorrect, string CorrectAnswer, string? Explanation);

/// <summary>The score of a paper.</summary>
public sealed record PaperResult(int Score, int Total, List<PaperMark> Results);

/// <summary>All answers of a paper.</summary>
public sealed record PaperAnswersInput([Required, MaxLength(50)] PracticeAnswer[] Answers);
