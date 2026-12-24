namespace LearnX.Api.Modules.Courses;

/// <summary>When does a student get a star? Change the rules here. No database, so it is easy to test.</summary>
public static class LearningPathRules
{
    /// <summary>The practice score (in percent) that is needed for the third star.</summary>
    public const int MasterScore = 80;

    /// <summary>
    /// Star 1: all materials of the topic are read. Star 2: one practice set is finished.
    /// Star 3: the best practice score is 80% or more.
    /// </summary>
    public static StopStars Stars(PathStopRow stop) =>
        new(
            Read: stop.MaterialCount > 0 && stop.DoneCount >= stop.MaterialCount,
            Practised: stop.PracticeCount > 0,
            Mastered: stop.BestPractice >= MasterScore
        );
}
