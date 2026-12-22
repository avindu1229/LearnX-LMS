namespace LearnX.Api.Modules.Courses;

// Flashcard data: the database rows, and what we send to the browser.

public sealed class FlashcardSetRow
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public int TopicId { get; init; }
    public string TopicName { get; init; } = "";
    public string Title { get; init; } = "";
    public string Language { get; init; } = "";
    public string Source { get; init; } = "";
    public string Visibility { get; init; } = "";
    public string Status { get; init; } = "";
    public int CardCount { get; init; }
    public int OwnerId { get; init; }
    public string OwnerName { get; init; } = "";
    public int DueCount { get; init; }
    public DateTime CreatedAt { get; init; }
}

/// <summary>One card.</summary>
public sealed class FlashcardDto
{
    public int Id { get; init; }
    public string Front { get; init; } = "";
    public string Back { get; init; } = "";
    public int OrderNo { get; init; }
    public DateTime? NextDueAt { get; init; }
}

/// <summary>One set of cards.</summary>
public sealed record FlashcardSetDto(
    int Id, int CourseId, int TopicId, string TopicName, string Title, string Language, string Source,
    string Visibility, string Status, int CardCount, PersonRef Owner, bool IsMine, int DueCount,
    DateTime CreatedAt
);
