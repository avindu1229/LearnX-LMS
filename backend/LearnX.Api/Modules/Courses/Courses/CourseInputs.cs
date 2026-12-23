using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// What the browser sends when somebody creates or changes a course. The rules in [ ] are checked automatically.

public sealed record CourseInput(
    [Range(1, int.MaxValue, ErrorMessage = "Choose a subject.")] int SubjectId,
    [
        Required,
        StringLength(20, MinimumLength = 2),
        RegularExpression("^[A-Za-z0-9-]+$", ErrorMessage = "Course code may contain letters, numbers and - only.")
    ]
        string CourseCode,
    [Required, StringLength(150, MinimumLength = 3)] string Title,
    [StringLength(4000)] string? Description,
    [Range(1, 13)] int? Grade, // empty = for every grade
    [StringLength(20)] string? Semester,
    [RegularExpression(@"^\d{4}/\d{4}$", ErrorMessage = "Academic year looks like 2026/2027.")] string? AcademicYear,
    [Range(0, 1_000_000)] decimal PriceLkr
);

/// <summary>A new course that an admin makes for a lecturer.</summary>
public sealed record AdminCourseInput(
    [Range(1, int.MaxValue, ErrorMessage = "Choose a lecturer.")] int LecturerId, [Required] CourseInput Course
);

/// <summary>The new status of a course.</summary>
public sealed record CourseStatusInput([Required, RegularExpression("^(DRAFT|PUBLISHED|ARCHIVED)$")] string Status);

/// <summary>Why the admin hides a course. The lecturer can read this reason.</summary>
public sealed record HideCourseInput([Required, StringLength(300, MinimumLength = 5)] string Reason);

/// <summary>The student to enrol.</summary>
public sealed record EnrollInput([Range(1, int.MaxValue)] int StudentId, [Range(1, int.MaxValue)] int CourseId);
