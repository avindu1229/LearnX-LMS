namespace LearnX.Api.Modules.Courses;

// Course data: the database row, and what we send to the browser.

public sealed class CourseRow
{
    public int Id { get; init; }
    public string CourseCode { get; init; } = "";
    public string Title { get; init; } = "";
    public string? Description { get; init; }
    public int SubjectId { get; init; }
    public string SubjectName { get; init; } = "";
    public int LecturerId { get; init; }
    public string LecturerName { get; init; } = "";
    public int? Grade { get; init; } // 1 to 13, or empty for every grade
    public string? Semester { get; init; }
    public string? AcademicYear { get; init; }
    public string Status { get; init; } = "";
    public int TopicCount { get; init; }
    public int StudentCount { get; init; }
    public decimal PriceLkr { get; init; }
    public string? HiddenReason { get; init; } // filled in when an admin has hidden the course
    public DateTime CreatedAt { get; init; }
    public DateTime UpdatedAt { get; init; }

    /// <summary>The short version, for lists.</summary>
    public CourseSummary ToSummary() =>
        new(
            Id,
            CourseCode,
            Title,
            new SubjectRef(SubjectId, SubjectName),
            new PersonRef(LecturerId, LecturerName),
            Grade,
            Semester,
            AcademicYear,
            Status,
            TopicCount,
            StudentCount,
            PriceLkr,
            HiddenReason
        );
}

/// <summary>A course in a list.</summary>
public sealed record CourseSummary(
    int Id, string CourseCode, string Title, SubjectRef Subject, PersonRef Lecturer, int? Grade,
    string? Semester, string? AcademicYear, string Status, int TopicCount, int StudentCount, decimal PriceLkr,
    string? HiddenReason
);

/// <summary>Everything the course page needs.</summary>
public sealed record CourseDetail(
    int Id, string CourseCode, string Title, SubjectRef Subject, PersonRef Lecturer, int? Grade,
    string? Semester, string? AcademicYear, string Status, int TopicCount, int StudentCount, decimal PriceLkr,
    string? HiddenReason, string? Description, IReadOnlyList<TopicDto> Topics, bool IsOwner, string? EnrollmentStatus,
    DateTime CreatedAt, DateTime UpdatedAt
);

/// <summary>One student in the course's student list.</summary>
public sealed class CourseStudentDto
{
    public int StudentId { get; init; }
    public string FullName { get; init; } = "";
    public string StudentNumber { get; init; } = "";
    public string Status { get; init; } = "";
    public string Source { get; init; } = "";
    public bool FullAccess { get; init; } // true: the whole course. false: only the opened months
    public int MonthCount { get; init; }
    public DateTime EnrolledAt { get; init; }
}
