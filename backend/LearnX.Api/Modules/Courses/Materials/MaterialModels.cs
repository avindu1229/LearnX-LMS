namespace LearnX.Api.Modules.Courses;

// Learning material data: the database row, and what we send to the browser.

public sealed class MaterialRow
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public int TopicId { get; init; }
    public string TopicName { get; init; } = "";
    public string Title { get; init; } = "";
    public string? Description { get; init; }
    public string Kind { get; init; } = "";
    public string LessonType { get; init; } = ""; // TUTE, PAPER or RECORDING
    public DateOnly LessonDate { get; init; }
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

    /// <summary>The version that goes to the browser.</summary>
    public MaterialDto ToDto(bool includeNote) =>
        new(
            Id,
            CourseId,
            TopicId,
            TopicName,
            Title,
            Description,
            Kind,
            LessonType,
            LessonDate,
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

    /// <summary>The version for a student without the month: only what it is, its topic and its date.</summary>
    public MaterialDto ToClosedDto() =>
        ToDto(false) with { Description = null, FileName = null, FileSize = null, ContentType = null, Url = null };
}

/// <summary>One material, as the browser sees it.</summary>
public sealed record MaterialDto(
    int Id, int CourseId, int TopicId, string TopicName, string Title, string? Description, string Kind,
    string LessonType, DateOnly LessonDate, string Language, string Status, string TextStatus, string? FileName, long? FileSize,
    string? ContentType, string? Url, string? NoteText, PersonRef UploadedBy, DateTime UploadedAt,
    DateTime UpdatedAt, bool? IsCompleted
);
