using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Assessment;

// What the browser sends when a lecturer marks answers and handles results.

public sealed record MarkInput(
    int QuestionId,
    [Range(0, 100)] decimal MarksAwarded,
    [StringLength(2000)] string? Feedback
);

/// <summary>The marks and the comment for one answer.</summary>
public sealed record MarksInput([Required] MarkInput[] Marks, [StringLength(2000)] string? OverallFeedback);

/// <summary>Which results to release.</summary>
public sealed record ResultIdsInput(int[]? ResultIds);
