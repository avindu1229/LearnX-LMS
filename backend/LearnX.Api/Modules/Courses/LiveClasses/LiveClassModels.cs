using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// Online classes: what we send to the browser, and what the lecturer fills in.

/// <summary>One live class. JoinLink is empty when the student does not have its month.</summary>
public sealed class LiveClassDto
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public string CourseTitle { get; init; } = "";
    public string Title { get; init; } = "";
    public DateTime StartsAt { get; init; }
    public int Minutes { get; init; }
    public int? PackageId { get; init; } // empty: every student of the course can join
    public string? PackageName { get; init; }
    public string? Period { get; init; } // the month, like 2026-12
    public bool IsOpen { get; init; }
    public bool IsOver { get; init; } // the class has ended
    public string? JoinLink { get; init; }
}

/// <summary>The form of a live class. The month is not asked: it is the month of the date.</summary>
public sealed record LiveClassInput(
    [Required, StringLength(150, MinimumLength = 2)] string Title,
    DateTimeOffset StartsAt,
    [Range(15, 480, ErrorMessage = "A class takes 15 minutes to 8 hours.")] int Minutes,
    [Required, StringLength(500), RegularExpression("^https://.+", ErrorMessage = "The link must start with https://")]
        string JoinLink,
    int? PackageId
);
