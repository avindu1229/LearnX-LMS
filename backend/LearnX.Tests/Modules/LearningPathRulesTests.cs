using LearnX.Api.Modules.Courses;

namespace LearnX.Tests.Modules;

/// <summary>Module 2: when a student gets the three stars of a topic.</summary>
public class LearningPathRulesTests
{
    [Theory]
    [InlineData(0, 0, 0, null, false, false, false)] // an empty topic gives no star
    [InlineData(2, 1, 0, null, false, false, false)] // one of two materials read
    [InlineData(2, 2, 0, null, true, false, false)] // everything read
    [InlineData(2, 2, 1, 79, true, true, false)] // practised, but below 80%
    [InlineData(2, 2, 3, 80, true, true, true)] // all three stars
    public void Stars_follow_the_rules(
        int materials, int done, int practice, int? best, bool read, bool practised, bool mastered
    )
    {
        var stop = new PathStopRow
        {
            MaterialCount = materials,
            DoneCount = done,
            PracticeCount = practice,
            BestPractice = best,
        };
        Assert.Equal(new StopStars(read, practised, mastered), LearningPathRules.Stars(stop));
    }
}
