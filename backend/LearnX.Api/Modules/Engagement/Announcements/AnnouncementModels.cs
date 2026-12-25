using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Engagement;

// Announcement data.

public sealed record AnnouncementInput(
    int? CourseId,
    [Required, StringLength(150, MinimumLength = 3)] string Title,
    [Required, StringLength(5000, MinimumLength = 3)] string Content,
    [Required, RegularExpression("^(NORMAL|IMPORTANT|URGENT)$")] string Priority,
    DateTime? ExpiresAt,
    bool SendEmail
);

/// <summary>One announcement, as read from the database.</summary>
public sealed class AnnouncementRow
{
    public int Id { get; init; }
    public int? CourseId { get; init; }
    public string? CourseTitle { get; init; }
    public string Title { get; init; } = "";
    public string Content { get; init; } = "";
    public string Priority { get; init; } = "";
    public int AuthorId { get; init; }
    public string AuthorName { get; init; } = "";
    public DateTime PublishedAt { get; init; }
    public DateTime? ExpiresAt { get; init; }
}
