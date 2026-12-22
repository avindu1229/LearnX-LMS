using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// Data of AI chats: what the browser sends, the database rows, and what we send back.

public sealed record NewConversationInput(
    [Required, RegularExpression("^(TUTOR|COURSE)$")] string Mode,
    int? CourseId,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [StringLength(100)] string? Title
);

public sealed record NewMessageInput(
    [Required, StringLength(2000, MinimumLength = 1)] string Content,
    int? TopicId,
    [RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string? Language
);

public sealed class ConversationRow
{
    public int Id { get; init; }
    public int? CourseId { get; init; }
    public string? CourseTitle { get; init; }
    public string Mode { get; init; } = "";
    public string Language { get; init; } = "";
    public string Title { get; init; } = "";
    public DateTime CreatedAt { get; init; }
    public DateTime UpdatedAt { get; init; }
}

public sealed class MessageRow
{
    public int Id { get; init; }
    public string Role { get; init; } = "";
    public string Content { get; init; } = "";
    public string Sources { get; init; } = "[]";
    public DateTime CreatedAt { get; init; }
}

public sealed record ChatMessageDto(
    int Id, string Role, string Content, IReadOnlyList<SourceDto> Sources, DateTime CreatedAt
);
