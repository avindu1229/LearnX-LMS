namespace LearnX.Api.Modules.Assessment;

// What the student's browser gets during an exam. Correct answers are never included.

public sealed record StudentExamDto(
    int Id, int CourseId, string CourseTitle, string Title, string ExamType, string? Instructions,
    int DurationMinutes, int AllowedAttempts, DateTime? StartsAt, DateTime? EndsAt, string Status,
    string? CancelReason, string? Phase, int QuestionCount, decimal TotalMarks, int AttemptsUsed,
    int? ActiveAttemptId, bool CanStart, int? ResultId
);

public sealed record AttemptOptionDto(int Id, string Text);

public sealed record AttemptAnswerDto(int? OptionId, string? Text);

public sealed record AttemptQuestionDto(
    int QuestionId, int OrderNo, string Type, string Text, decimal Marks,
    IReadOnlyList<AttemptOptionDto>? Options, AttemptAnswerDto? Answer, bool Flagged
);

public sealed record AttemptDto(
    int Id, int ExamId, string ExamTitle, string Status, DateTime StartedAt, DateTime ExpiresAt,
    DateTime ServerNow, DateTime? SubmittedAt, IReadOnlyList<AttemptQuestionDto> Questions,
    IReadOnlyList<object> Uploads
);
