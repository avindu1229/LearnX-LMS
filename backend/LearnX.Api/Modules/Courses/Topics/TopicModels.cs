using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// Topic data (a course is divided into topics).

public sealed class TopicDto
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public string Name { get; init; } = "";
    public string? Description { get; init; }
    public int OrderNo { get; init; }
    public int MaterialCount { get; init; }
}

/// <summary>The name and description of a topic.</summary>
public sealed record TopicInput(
    [Required, StringLength(150, MinimumLength = 2)] string Name,
    [StringLength(500)] string? Description
);

/// <summary>All topic ids in the new order.</summary>
public sealed record TopicOrderInput([Required, MinLength(1)] int[] TopicIds);
