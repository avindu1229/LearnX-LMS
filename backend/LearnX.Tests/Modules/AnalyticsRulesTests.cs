using LearnX.Api.Modules.Analytics;

namespace LearnX.Tests.Modules;

/// <summary>Module 4 rules: topic status bands, trend, readiness formula, priorities and study plans.</summary>
public class AnalyticsRulesTests
{
    private static readonly AnalyticsSettings S = AnalyticsSettings.Default;

    [Theory]
    [InlineData(0, "WEAK")]
    [InlineData(49, "WEAK")]
    [InlineData(50, "NEEDS_IMPROVEMENT")]
    [InlineData(70, "GOOD")]
    [InlineData(85, "STRONG")]
    public void Status_bands(decimal pct, string expected) => Assert.Equal(expected, AnalyticsRules.Status(pct, S));

    [Fact]
    public void Topic_percentage_is_marks_weighted_and_change_compares_with_before_the_last_exam()
    {
        var d1 = new DateTime(2026, 12, 1, 0, 0, 0, DateTimeKind.Utc);
        var d2 = d1.AddDays(7);
        Outcome O(decimal max, decimal got, DateTime at) =>
            new()
            {
                TopicId = 1,
                TopicName = "Forces",
                MaxMarks = max,
                MarksAwarded = got,
                IsCorrect = got >= max,
                ReleasedAt = at,
            };
        var t = AnalyticsRules.Topics([O(2, 0, d1), O(2, 0, d1), O(4, 4, d2)], S).Single();
        Assert.Equal(50m, t.Percentage); // 4 of 8 marks
        Assert.Equal("NEEDS_IMPROVEMENT", t.Status);
        Assert.Equal(50m, t.Change); // 0% before the second exam
        Assert.Equal(1, t.QuestionsCorrect);
    }

    [Fact]
    public void Trend_needs_two_results_and_a_5_point_move()
    {
        Assert.Equal("NOT_ENOUGH_DATA", AnalyticsRules.Trend([70]).Trend);
        Assert.Equal("IMPROVING", AnalyticsRules.Trend([50, 60]).Trend);
        Assert.Equal("STABLE", AnalyticsRules.Trend([60, 62, 61]).Trend);
        Assert.Equal("DECLINING", AnalyticsRules.Trend([80, 80, 60, 60]).Trend);
    }

    [Fact]
    public void Readiness_formula_and_levels()
    {
        Assert.Equal((76m, "READY"), ReadinessRules.Readiness(80, 70, 75, 0, S)); // 40 + 21 + 15
        Assert.Equal((66m, "ALMOST_READY"), ReadinessRules.Readiness(80, 70, 75, 2, S));
        Assert.Equal((0m, "NOT_READY"), ReadinessRules.Readiness(5, null, null, 3, S)); // clamped at 0
        Assert.Equal(80m, ReadinessRules.Readiness(80, null, null, 0, S).Readiness); // missing parts are re-weighted
    }

    [Fact]
    public void Priority_rule()
    {
        Assert.Equal("HIGH", RecommendationRules.Priority("WEAK", true, false));
        Assert.Equal("HIGH", RecommendationRules.Priority("WEAK", false, true));
        Assert.Equal("MEDIUM", RecommendationRules.Priority("WEAK", false, false));
        Assert.Equal("MEDIUM", RecommendationRules.Priority("NEEDS_IMPROVEMENT", true, true));
        Assert.Equal("LOW", RecommendationRules.Priority("GOOD", true, true));
    }

    [Fact]
    public void Closed_advice_comes_back_only_after_a_newer_result()
    {
        var result = new DateTime(2026, 12, 10, 0, 0, 0, DateTimeKind.Utc);
        Assert.True(RecommendationRules.ShouldSuggest(null, result)); // never closed
        Assert.False(RecommendationRules.ShouldSuggest(result.AddDays(1), result)); // closed after the last result
        Assert.True(RecommendationRules.ShouldSuggest(result.AddDays(1), result.AddDays(7))); // a new result came
    }

    [Fact]
    public void Study_plan_puts_weak_topics_first_and_a_mock_exam_before_the_exam()
    {
        var start = new DateOnly(2026, 12, 17);
        PlanTopic[] topics = [new(1, "Momentum", "WEAK", 20), new(2, "Forces", "GOOD", 80)];
        var plan = StudyPlanRules.BuildPlan(topics, start, 7, 60, 9, start.AddDays(4));
        Assert.Equal(1, plan[0].TopicId);
        Assert.Equal("HIGH", plan[0].Priority);
        Assert.Contains(plan, i => i.ActivityType == "MOCK_EXAM" && i.Date == start.AddDays(3));
        Assert.DoesNotContain(plan, i => i.Date >= start.AddDays(4));
        Assert.All(plan.GroupBy(i => i.Date), g => Assert.True(g.Sum(i => i.DurationMinutes) <= 60));
        Assert.True(plan.Count(i => i.TopicId == 1) > plan.Count(i => i.TopicId == 2));
    }
}
