using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// Topic data (a course is divided into topics).

public sealed class TopicDto
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public string Name { get; init; } = "";
    public string? Description { get; init; }
    public int? PackageId { get; init; } // empty: the topic is open to every student of the course
    public string? PackageName { get; init; }
    public string? Period { get; init; } // the month, like 2026-12
    public bool IsOpen { get; init; } // false: this student did not get the month yet
    public int OrderNo { get; init; }
    public int MaterialCount { get; init; }
}

/// <summary>The name and description of a topic, and its month. Package and month are both filled in or both empty.</summary>
public sealed record TopicInput(
    [Required, StringLength(150, MinimumLength = 2)] string Name,
    [StringLength(500)] string? Description,
    int? PackageId,
    [RegularExpression("^[0-9]{4}-(0[1-9]|1[0-2])$", ErrorMessage = "Choose a month.")] string? Period
);

/// <summary>All topic ids in the new order.</summary>
public sealed record TopicOrderInput([Required, MinLength(1)] int[] TopicIds);
