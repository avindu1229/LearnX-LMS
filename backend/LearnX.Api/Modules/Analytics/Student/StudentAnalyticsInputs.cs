using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Analytics;

// What the browser sends from the student's progress pages.

public sealed record RecStatusInput([Required, RegularExpression("^(DONE|DISMISSED)$")] string Status);

public sealed record StudyPlanInput(
    int? CourseId,
    int? ExamId,
    [Range(3, 14)] int Days,
    [Range(15, 240)] int MinutesPerDay,
    bool UseAi
);

public sealed record PlanItemInput([Required, RegularExpression("^(TODO|DONE|SKIPPED)$")] string Status);

public sealed record AssistantInput([Required, StringLength(500, MinimumLength = 3)] string Question, int? CourseId);
