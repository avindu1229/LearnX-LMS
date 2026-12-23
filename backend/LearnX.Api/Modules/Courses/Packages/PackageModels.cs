using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// Packages are the classes of a lecturer (theory, revision, paper). Here are their data, and opening one month for a student.

/// <summary>One package, with the number of topics in it.</summary>
public sealed class PackageDto
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public string Kind { get; init; } = "";
    public string Name { get; init; } = "";
    public int TopicCount { get; init; }
}

/// <summary>The type and the name of a package.</summary>
public sealed record PackageInput(
    [Required, RegularExpression("^(MAIN|REVISION|PAPER|OTHER)$")] string Kind,
    [Required, StringLength(100, MinimumLength = 2)] string Name
);

/// <summary>The class a lecturer asks for, in their own words.</summary>
public sealed record ClassRequestInput([Required, StringLength(200, MinimumLength = 2)] string Name);

/// <summary>The month that an admin opens for a student.</summary>
public sealed record OpenMonthInput(
    [Range(1, int.MaxValue, ErrorMessage = "Choose a student.")] int StudentId,
    [Range(1, int.MaxValue, ErrorMessage = "Choose a class.")] int PackageId,
    [Required, RegularExpression("^[0-9]{4}-(0[1-9]|1[0-2])$", ErrorMessage = "Choose a month.")] string Period
);
