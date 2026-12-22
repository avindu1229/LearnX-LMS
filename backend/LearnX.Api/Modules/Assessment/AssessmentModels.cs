using System.ComponentModel.DataAnnotations;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

// ---------- Requests ----------

public sealed record OptionInput([Required, StringLength(500, MinimumLength = 1)] string Text, bool IsCorrect);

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

public sealed record QuestionStatusInput(
    [Required, RegularExpression("^(DRAFT|APPROVED|REJECTED|ARCHIVED)$")] string Status,
    [StringLength(500)] string? Reason
);

public sealed record BulkStatusInput(
    [Required, MinLength(1), MaxLength(100)] int[] QuestionIds,
    [Required, RegularExpression("^(DRAFT|APPROVED|REJECTED|ARCHIVED)$")] string Status,
    [StringLength(500)] string? Reason
);

public sealed record AiQuestionsInput(
    [Range(1, int.MaxValue)] int TopicId,
    [RegularExpression("^(MCQ|TRUE_FALSE|FILL_BLANK|SHORT_ANSWER)$")] string? Type,
    [Required, RegularExpression("^(EASY|MEDIUM|HARD)$")] string Difficulty,
    [Range(1, 10)] int Count,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [StringLength(300)] string? Focus
);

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

public sealed record ExamQuestionInput([Range(1, int.MaxValue)] int QuestionId, [Range(0.5, 100)] decimal? Marks);

public sealed record ExamQuestionsInput([Required, MaxLength(100)] ExamQuestionInput[] Questions);

public sealed record ScheduleInput(DateTime StartsAt, DateTime EndsAt);

public sealed record CancelInput([Required, StringLength(500, MinimumLength = 3)] string Reason);

public sealed record SuggestInput(
    [Range(1, 100)] int Count,
    int[]? TopicIds,
    string[]? Types,
    Dictionary<string, int> Distribution
);

public sealed record AnswerInput(int? OptionId, [StringLength(10_000)] string? Text, bool? Flagged);

public sealed record ClientEvent([Required] string Type, int? QuestionId, DateTime? At);

public sealed record EventsInput([Required, MaxLength(50)] ClientEvent[] Events);

public sealed record MarkInput(
    int QuestionId,
    [Range(0, 100)] decimal MarksAwarded,
    [StringLength(2000)] string? Feedback
);

public sealed record MarksInput([Required] MarkInput[] Marks, [StringLength(2000)] string? OverallFeedback);

public sealed record ResultIdsInput(int[]? ResultIds);

// ---------- Rows ----------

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

public sealed class OptionRow
{
    public int Id { get; init; }
    public int QuestionId { get; init; }
    public string OptionText { get; init; } = "";
    public bool IsCorrect { get; init; }
    public int OrderNo { get; init; }
}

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
