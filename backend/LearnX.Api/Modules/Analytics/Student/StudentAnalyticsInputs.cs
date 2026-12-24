using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Analytics;

// What the browser sends from the student's progress pages.

public sealed record RecStatusInput([Required, RegularExpression("^(DONE|DISMISSED)$")] string Status);

/// <summary>What the student wants from the study plan.</summary>
public sealed record StudyPlanInput(
    int? CourseId,
    int? ExamId,
    [Range(3, 14)] int Days,
    [Range(15, 240)] int MinutesPerDay,
    bool UseAi
);

/// <summary>The new status of one plan task.</summary>
public sealed record PlanItemInput([Required, RegularExpression("^(TODO|DONE|SKIPPED)$")] string Status);

/// <summary>The question for the study assistant.</summary>
public sealed record AssistantInput([Required, StringLength(500, MinimumLength = 3)] string Question, int? CourseId);
