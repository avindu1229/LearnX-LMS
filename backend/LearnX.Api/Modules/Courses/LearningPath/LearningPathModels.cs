namespace LearnX.Api.Modules.Courses;

// The learning path: each topic is one stop on the road, and a stop has three stars.

/// <summary>What the database knows about one student and one topic.</summary>
public sealed class PathStopRow
{
    public int TopicId { get; init; }
    public int MaterialCount { get; init; }
    public int DoneCount { get; init; }
    public int PracticeCount { get; init; }
    public int? BestPractice { get; init; } // the best practice score in percent
    public int FlashcardSets { get; init; }
}

/// <summary>The three stars of a stop.</summary>
public sealed record StopStars(bool Read, bool Practised, bool Mastered);

/// <summary>One stop, ready for the page.</summary>
public sealed record PathStop(
    int TopicId, int MaterialCount, int DoneCount, int PracticeCount, int? BestPractice, int FlashcardSets,
    StopStars Stars
);

/// <summary>How far a student is in one course, for the course cards.</summary>
public sealed class CourseProgress
{
    public int CourseId { get; init; }
    public int MaterialCount { get; init; }
    public int DoneCount { get; init; }
}
