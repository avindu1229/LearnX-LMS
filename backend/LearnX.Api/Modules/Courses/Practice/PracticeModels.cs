using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// Practice data: what the browser sends, and the database rows.

public sealed record PracticeInput(
    [Range(1, int.MaxValue)] int CourseId,
    [Range(1, int.MaxValue)] int TopicId,
    [Required, RegularExpression("^(MCQ|TRUE_FALSE|FILL_BLANK|SHORT_ANSWER)$")] string QuestionType,
    [Required, RegularExpression("^(EASY|MEDIUM|HARD)$")] string Difficulty,
    [Range(1, 10)] int Count,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language
);

/// <summary>The student's answer to one question.</summary>
public sealed record PracticeAnswer(int QuestionId, int? OptionId, [StringLength(1000)] string? Text);

/// <summary>All answers that should be checked.</summary>
public sealed record PracticeCheckInput([Required] PracticeAnswer[] Answers);

/// <summary>One practice set, as read from the database.</summary>
public sealed class PracticeSetRow
{
    public int Id { get; init; }
    public int StudentId { get; init; }
    public int CourseId { get; init; }
    public int TopicId { get; init; }
    public string TopicName { get; init; } = "";
    public string QuestionType { get; init; } = "";
    public string Difficulty { get; init; } = "";
    public string Language { get; init; } = "";
    public int Total { get; init; }
    public decimal? Score { get; init; }
    public DateTime? CheckedAt { get; init; }
    public DateTime CreatedAt { get; init; }
}

/// <summary>One practice question, as read from the database.</summary>
public sealed class PracticeQuestionRow
{
    public int Id { get; init; }
    public string QuestionType { get; init; } = "";
    public string QuestionText { get; init; } = "";
    public string? Options { get; init; }
    public string? CorrectAnswer { get; init; }
    public string? AcceptedAnswers { get; init; }
    public string? Explanation { get; init; }
    public string? StudentAnswer { get; init; }
    public bool? IsCorrect { get; init; }
}
