using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Assessment;

// What the browser sends when a lecturer builds an exam.

public sealed record ExamInput(
    [Required, StringLength(150, MinimumLength = 3)] string Title,
    [StringLength(2000)] string? Description,
    [StringLength(4000)] string? Instructions,
    [Required, RegularExpression("^(QUIZ|MIDTERM|FINAL|MOCK)$")] string ExamType,
    [Range(1, 300)] int DurationMinutes,
    [Range(1, 5)] int AllowedAttempts,
    bool ShuffleQuestions,
    bool ShuffleOptions,
    [Range(0, 100)] decimal? PassPercentage
);

/// <summary>One question and its marks.</summary>
public sealed record ExamQuestionInput([Range(1, int.MaxValue)] int QuestionId, [Range(0.5, 100)] decimal? Marks);

/// <summary>All questions of the exam, in order.</summary>
public sealed record ExamQuestionsInput([Required, MaxLength(100)] ExamQuestionInput[] Questions);

/// <summary>When the exam opens and closes.</summary>
public sealed record ScheduleInput(DateTime StartsAt, DateTime EndsAt);

/// <summary>Why the exam is cancelled.</summary>
public sealed record CancelInput([Required, StringLength(500, MinimumLength = 3)] string Reason);

/// <summary>How many questions the system should pick, and how hard.</summary>
public sealed record SuggestInput(
    [Range(1, 100)] int Count,
    int[]? TopicIds,
    string[]? Types,
    Dictionary<string, int> Distribution
);
