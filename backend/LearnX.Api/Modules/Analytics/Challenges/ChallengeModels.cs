namespace LearnX.Api.Modules.Analytics;

/// <summary>One challenge in a list. FromName is a short name such as "Nimali S.".</summary>
public sealed record ChallengeDto(
    int Id, int TopicId, string TopicName, string CourseTitle, string FromName, DateTime CreatedAt,
    int Questions, int DoneBy, int? MyScore, int? MyTotal
);

/// <summary>One challenge, as read from the database.</summary>
public sealed class ChallengeRow
{
    public int Id { get; init; }
    public int TopicId { get; init; }
    public string TopicName { get; init; } = "";
    public string CourseTitle { get; init; } = "";
    public string FromName { get; init; } = "";
    public DateTime CreatedAt { get; init; }
    public int Questions { get; init; }
    public int DoneBy { get; init; }
    public int? MyScore { get; init; }
    public int? MyTotal { get; init; }
}
