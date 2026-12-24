using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// What the browser sends when an admin assigns a lecturer or changes a course. The rules in [ ] are checked automatically.

public sealed record CourseInput(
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
    [RegularExpression(@"^\d{4}/\d{4}$", ErrorMessage = "Academic year looks like 2026/2027.")] string? AcademicYear
);

/// <summary>The lecturer an admin puts into a course, and the classes they start with (MAIN, REVISION, PAPER).</summary>
public sealed record AssignLecturerInput(
    [Range(1, int.MaxValue, ErrorMessage = "Choose a course.")] int SubjectId,
    [Range(1, int.MaxValue, ErrorMessage = "Choose a lecturer.")] int LecturerId,
    [Range(1, 13)] int? Grade, // empty = for every grade
    [StringLength(4000)] string? Description,
    [Required, MinLength(1, ErrorMessage = "Choose at least one class.")] string[] Classes
);

/// <summary>The new status of a course.</summary>
public sealed record CourseStatusInput([Required, RegularExpression("^(DRAFT|PUBLISHED|ARCHIVED)$")] string Status);

/// <summary>Why the admin hides a course. The lecturer can read this reason.</summary>
public sealed record HideCourseInput([Required, StringLength(300, MinimumLength = 5)] string Reason);

/// <summary>The student to enrol.</summary>
public sealed record EnrollInput([Range(1, int.MaxValue)] int StudentId, [Range(1, int.MaxValue)] int CourseId);
