using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// ---------- Shared small types ----------

public sealed record PersonRef(int Id, string FullName);

public sealed record SubjectRef(int Id, string Name);

public static class Lang
{
    public const string Pattern = "^(EN|SI|BI)$";
    public const string Message = "Language must be EN, SI or BI.";

    public static string Name(string code) =>
        code switch
        {
            "SI" => "Sinhala",
            "BI" => "Singlish (Sinhala mixed with English)",
            _ => "English",
        };
}

// ---------- Rows (flat, from SQL) ----------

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
    public string? Semester { get; init; }
    public string? AcademicYear { get; init; }
    public string Status { get; init; } = "";
    public int TopicCount { get; init; }
    public int StudentCount { get; init; }
    public decimal PriceLkr { get; init; }
    public DateTime CreatedAt { get; init; }
    public DateTime UpdatedAt { get; init; }

    public CourseSummary ToSummary() =>
        new(
            Id,
            CourseCode,
            Title,
            new SubjectRef(SubjectId, SubjectName),
            new PersonRef(LecturerId, LecturerName),
            Semester,
            AcademicYear,
            Status,
            TopicCount,
            StudentCount,
            PriceLkr
        );
}

public sealed record CourseSummary(
    int Id, string CourseCode, string Title, SubjectRef Subject, PersonRef Lecturer, string? Semester,
    string? AcademicYear, string Status, int TopicCount, int StudentCount, decimal PriceLkr
);

public sealed record CourseDetail(
    int Id, string CourseCode, string Title, SubjectRef Subject, PersonRef Lecturer, string? Semester,
    string? AcademicYear, string Status, int TopicCount, int StudentCount, decimal PriceLkr,
    string? Description, IReadOnlyList<TopicDto> Topics, bool IsOwner, string? EnrollmentStatus,
    DateTime CreatedAt, DateTime UpdatedAt
);

public sealed class SubjectDto
{
    public int Id { get; init; }
    public string Name { get; init; } = "";
    public string? Description { get; init; }
    public int CourseCount { get; init; }
}

public sealed class TopicDto
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public string Name { get; init; } = "";
    public string? Description { get; init; }
    public int OrderNo { get; init; }
    public int MaterialCount { get; init; }
}

public sealed class CourseStudentDto
{
    public int StudentId { get; init; }
    public string FullName { get; init; } = "";
    public string StudentNumber { get; init; } = "";
    public string Status { get; init; } = "";
    public string Source { get; init; } = "";
    public DateTime EnrolledAt { get; init; }
}

public sealed class MaterialRow
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public int TopicId { get; init; }
    public string TopicName { get; init; } = "";
    public string Title { get; init; } = "";
    public string? Description { get; init; }
    public string Kind { get; init; } = "";
    public string Language { get; init; } = "";
    public string Status { get; init; } = "";
    public string TextStatus { get; init; } = "";
    public int? FileId { get; init; }
    public string? FileName { get; init; }
    public long? FileSize { get; init; }
    public string? ContentType { get; init; }
    public string? Url { get; init; }
    public string? NoteText { get; init; }
    public int UploadedById { get; init; }
    public string UploadedByName { get; init; } = "";
    public DateTime UploadedAt { get; init; }
    public DateTime UpdatedAt { get; init; }
    public DateTime? PublishedAt { get; init; }
    public bool? IsCompleted { get; init; }

    public MaterialDto ToDto(bool includeNote) =>
        new(
            Id,
            CourseId,
            TopicId,
            TopicName,
            Title,
            Description,
            Kind,
            Language,
            Status,
            TextStatus,
            FileName,
            FileSize,
            ContentType,
            Url,
            includeNote ? NoteText : null,
            new PersonRef(UploadedById, UploadedByName),
            UploadedAt,
            UpdatedAt,
            IsCompleted
        );
}

public sealed record MaterialDto(
    int Id, int CourseId, int TopicId, string TopicName, string Title, string? Description, string Kind,
    string Language, string Status, string TextStatus, string? FileName, long? FileSize,
    string? ContentType, string? Url, string? NoteText, PersonRef UploadedBy, DateTime UploadedAt,
    DateTime UpdatedAt, bool? IsCompleted
);

// ---------- Requests ----------

public sealed record SubjectInput(
    [Required, StringLength(100, MinimumLength = 2)] string Name,
    [StringLength(500)] string? Description
);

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
    [StringLength(20)] string? Semester,
    [RegularExpression(@"^\d{4}/\d{4}$", ErrorMessage = "Academic year looks like 2026/2027.")] string? AcademicYear,
    [Range(0, 1_000_000)] decimal PriceLkr,
    int? LecturerId = null
);

public sealed record CourseStatusInput([Required, RegularExpression("^(DRAFT|PUBLISHED|ARCHIVED)$")] string Status);

public sealed record TopicInput(
    [Required, StringLength(150, MinimumLength = 2)] string Name,
    [StringLength(500)] string? Description
);

public sealed record TopicOrderInput([Required, MinLength(1)] int[] TopicIds);

public sealed record EnrollInput([Range(1, int.MaxValue)] int StudentId, [Range(1, int.MaxValue)] int CourseId);

public sealed record MaterialUpdateInput(
    [Required, StringLength(150, MinimumLength = 2)] string Title,
    [StringLength(1000)] string? Description,
    [Range(1, int.MaxValue)] int TopicId,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [Required, RegularExpression("^(DRAFT|PUBLISHED|ARCHIVED)$")] string Status
);

/// <summary>Multipart form for a new material: a file, OR text (a note), OR a url (a link).</summary>
public sealed class MaterialForm
{
    public IFormFile? File { get; init; }

    [StringLength(50_000)]
    public string? Text { get; init; }

    [StringLength(500), Url]
    public string? Url { get; init; }

    [Range(1, int.MaxValue, ErrorMessage = "Choose a topic.")]
    public int TopicId { get; init; }

    [Required, StringLength(150, MinimumLength = 2)]
    public string Title { get; init; } = "";

    [StringLength(1000)]
    public string? Description { get; init; }

    [RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)]
    public string Language { get; init; } = "EN";
    public bool Publish { get; init; }
}
