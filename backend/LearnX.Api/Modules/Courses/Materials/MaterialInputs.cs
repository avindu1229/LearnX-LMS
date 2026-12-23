using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// What the browser sends when a lecturer adds or changes a material.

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

    /// <summary>True when the url is the recording of a class.</summary>
    public bool IsRecording { get; init; }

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
