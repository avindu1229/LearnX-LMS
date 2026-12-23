using System.ComponentModel.DataAnnotations;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

// What the browser sends for the question bank.

public sealed record OptionInput([Required, StringLength(500, MinimumLength = 1)] string Text, bool IsCorrect);

/// <summary>What the lecturer fills in for a question.</summary>
public sealed record QuestionInput(
    [Range(1, int.MaxValue, ErrorMessage = "Choose a topic.")] int TopicId,
    [Required, RegularExpression("^(MCQ|TRUE_FALSE|FILL_BLANK|SHORT_ANSWER|STRUCTURED|ESSAY)$")] string Type,
    [Required, RegularExpression("^(EASY|MEDIUM|HARD)$")] string Difficulty,
    [Range(0.5, 100)] decimal Marks,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [Required, StringLength(4000, MinimumLength = 3)] string Text,
    [StringLength(2000)] string? Explanation,
    OptionInput[]? Options,
    [RegularExpression("^(TRUE|FALSE)$")] string? CorrectAnswer,
    string[]? AcceptedAnswers,
    [StringLength(4000)] string? ModelAnswer
);

/// <summary>The new status of a question.</summary>
public sealed record QuestionStatusInput(
    [Required, RegularExpression("^(DRAFT|APPROVED|REJECTED|ARCHIVED)$")] string Status,
    [StringLength(500)] string? Reason
);

/// <summary>The new status for many questions.</summary>
public sealed record BulkStatusInput(
    [Required, MinLength(1), MaxLength(100)] int[] QuestionIds,
    [Required, RegularExpression("^(DRAFT|APPROVED|REJECTED|ARCHIVED)$")] string Status,
    [StringLength(500)] string? Reason
);

/// <summary>What the AI needs to write questions.</summary>
public sealed record AiQuestionsInput(
    [Range(1, int.MaxValue)] int TopicId,
    [RegularExpression("^(MCQ|TRUE_FALSE|FILL_BLANK|SHORT_ANSWER)$")] string? Type,
    [Required, RegularExpression("^(EASY|MEDIUM|HARD)$")] string Difficulty,
    [Range(1, 10)] int Count,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [StringLength(300)] string? Focus
);
