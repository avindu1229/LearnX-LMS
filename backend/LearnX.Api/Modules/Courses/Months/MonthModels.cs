using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// The months of a class: what we send to the browser, and what the lecturer fills in.

/// <summary>One month of a class, with the number of lessons in it.</summary>
public sealed class MonthDto
{
    public int Id { get; init; }
    public int PackageId { get; init; }
    public string Period { get; init; } = ""; // like 2026-12
    public string? Title { get; init; }
    public bool IsOpen { get; init; } // false: this student does not have the month
    public string[] TopicNames { get; init; } = [];
    public int Tutes { get; init; }
    public int Papers { get; init; }
    public int Recordings { get; init; }
    public int Drafts { get; init; } // only the lecturer and the admin see drafts
    public int LiveClasses { get; init; }
    public DateTime? NextLiveAt { get; init; }
}

/// <summary>One class together with its course, for the class cards.</summary>
public sealed record ClassWithCourse(PackageDto Class, CourseSummary Course);

/// <summary>The page of one class: its months.</summary>
public sealed record ClassPage(PackageDto Class, CourseSummary Course, bool IsOwner, IReadOnlyList<MonthDto> Months);

/// <summary>The lessons of one month. Class and Month are empty on the page "For every student".</summary>
public sealed record LessonsPage(
    PackageDto? Class, MonthDto? Month, CourseSummary Course, bool IsOwner, bool IsOpen,
    IReadOnlyList<TopicDto> Topics, IReadOnlyList<MaterialDto> Lessons, IReadOnlyList<LiveClassDto> LiveClasses
);

/// <summary>A new month.</summary>
public sealed record MonthInput(
    [Required, RegularExpression("^20[0-9]{2}-(0[1-9]|1[0-2])$", ErrorMessage = "Choose a month.")] string Period,
    [StringLength(150)] string? Title
);

/// <summary>A new title for a month. The month itself does not change.</summary>
public sealed record MonthTitleInput([StringLength(150)] string? Title);
