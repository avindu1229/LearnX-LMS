using LearnX.Api.Modules.Courses;

namespace LearnX.Tests.Modules;

/// <summary>The message when a topic cannot be deleted.</summary>
public class TopicContentTests
{
    [Fact]
    public void An_empty_topic_has_no_problem() => Assert.Null(new TopicContent(0, 0, 0, 0, 0).Problem());

    [Fact]
    public void The_message_names_everything_inside()
    {
        var problem = new TopicContent(1, 2, 0, 0, 3).Problem();
        Assert.Contains("1 lesson in this month", problem);
        Assert.Contains("2 questions in the Question bank", problem);
        Assert.Contains("3 practice tests that students did", problem);
        Assert.DoesNotContain("flashcard", problem);
    }
}
