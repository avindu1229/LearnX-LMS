using LearnX.Api.Common.Engagement;
using LearnX.Api.Modules.Engagement;

namespace LearnX.Tests.Modules;

/// <summary>Module 5 rules: XP per activity, levels, streaks and privacy-safe leaderboard names.</summary>
public class EngagementRulesTests
{
    [Fact]
    public void Xp_per_activity()
    {
        Assert.Equal(15, EngagementRules.Points(LearningActivity.ExamSubmitted));
        Assert.Equal(10, EngagementRules.Points(LearningActivity.PracticeCompleted));
        Assert.Equal(0, EngagementRules.Points(LearningActivity.TutorQuestion));
    }

    [Theory]
    [InlineData(0, 1, 0)]
    [InlineData(99, 1, 99)]
    [InlineData(100, 2, 0)]
    [InlineData(250, 3, 50)]
    public void Level_is_every_100_xp(int xp, int level, int current) =>
        Assert.Equal((level, current, 100), EngagementRules.Level(xp));

    [Fact]
    public void Streak_grows_on_consecutive_days_and_restarts_after_a_gap()
    {
        var today = new DateOnly(2026, 12, 17);
        Assert.Equal((1, 1), EngagementRules.NextStreak(0, 0, null, today));
        Assert.Equal((4, 4), EngagementRules.NextStreak(3, 3, today.AddDays(-1), today));
        Assert.Equal((3, 5), EngagementRules.NextStreak(3, 5, today, today));
        Assert.Equal((1, 9), EngagementRules.NextStreak(9, 9, today.AddDays(-3), today));
    }

    [Theory]
    [InlineData("Kasun Perera", "Kasun P.", "KP")]
    [InlineData("Nimali", "Nimali", "N")]
    [InlineData("  Ruwan  Kumara  Silva ", "Ruwan S.", "RK")]
    public void Leaderboard_names_are_shortened(string full, string display, string initials)
    {
        Assert.Equal(display, EngagementRules.DisplayName(full));
        Assert.Equal(initials, EngagementRules.Initials(full));
    }
}
