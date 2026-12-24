using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

// What we send to the lecturer's browser for one question.

public sealed record QuestionOptionDto(int Id, string Text, bool IsCorrect, int OrderNo);

/// <summary>One question, as the lecturer sees it.</summary>
public sealed record QuestionDto(
    int Id, int CourseId, int TopicId, string TopicName, string Type, string Difficulty, decimal Marks,
    string Language, string Text, string? Explanation, IReadOnlyList<QuestionOptionDto>? Options,
    string? CorrectAnswer, IReadOnlyList<string>? AcceptedAnswers, string? ModelAnswer, string Status,
    string Source, int Version, int UsedInExams, PersonRef CreatedBy, DateTime CreatedAt,
    DateTime UpdatedAt, string? RejectReason
);
