namespace LearnX.Api.Modules.Courses;

/// <summary>A practice question after validation, ready to save.</summary>
public sealed record ValidQuestion(
    string Type,
    string Text,
    IReadOnlyList<(int Id, string Text)>? Options,
    string CorrectAnswer,
    IReadOnlyList<string>? Accepted,
    string? Explanation
);
