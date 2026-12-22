using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

public sealed record SummaryInput(
    [Range(1, int.MaxValue)] int CourseId,
    int? MaterialId,
    int? TopicId,
    [Required, RegularExpression("^(SHORT|MEDIUM|DETAILED)$")] string Length,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language
);
