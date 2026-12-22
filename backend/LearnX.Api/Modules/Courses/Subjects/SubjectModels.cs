using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// Subject data (for example "Science").

public sealed class SubjectDto
{
    public int Id { get; init; }
    public string Name { get; init; } = "";
    public string? Description { get; init; }
    public int CourseCount { get; init; }
}

/// <summary>The name and description of a subject.</summary>
public sealed record SubjectInput(
    [Required, StringLength(100, MinimumLength = 2)] string Name,
    [StringLength(500)] string? Description
);
