using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

/// <summary>Which topic or material to summarise, how long, and in which language.</summary>
public sealed record SummaryInput(
    [Range(1, int.MaxValue)] int CourseId,
    int? MaterialId,
    int? TopicId,
    [Required, RegularExpression("^(SHORT|MEDIUM|DETAILED)$")] string Length,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language
);
