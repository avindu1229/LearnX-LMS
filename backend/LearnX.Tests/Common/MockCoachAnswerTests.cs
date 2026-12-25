using LearnX.Api.Common.Ai;

namespace LearnX.Tests.Common;

/// <summary>Checks that the pretend study coach uses the student's own numbers.</summary>
public class MockCoachAnswerTests
{
    /// <summary>The first topic is the weakest and the last topic is the best.</summary>
    [Fact]
    public void Answer_names_the_weakest_and_the_best_topic()
    {
        var answer = MockCoachAnswer.From(
            "Facts:\nTopic performance: Electricity 38% weak; Photosynthesis 95% strong\n\nQuestion: How am I doing?"
        );
        Assert.Contains("Start with **Electricity 38% weak**", answer);
        Assert.Contains("best topic is **Photosynthesis 95% strong**", answer);
    }

    /// <summary>A new student gets a friendly answer, not an empty one.</summary>
    [Fact]
    public void Answer_without_results_suggests_practice() =>
        Assert.Contains("no exam results yet", MockCoachAnswer.From("Facts:\nThe student has no results.\n\nQuestion: Hi?"));
}
