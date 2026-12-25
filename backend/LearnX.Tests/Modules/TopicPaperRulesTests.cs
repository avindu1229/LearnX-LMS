using LearnX.Api.Modules.Analytics;
using LearnX.Api.Modules.Courses;

namespace LearnX.Tests.Modules;

/// <summary>Checks how a topic paper is shown and marked.</summary>
public class TopicPaperRulesTests
{
    private static readonly List<BankQuestion> Questions =
    [
        new()
        {
            Id = 1, QuestionType = "MCQ", RightAnswer = "8",
            Options = """[{"id": 7, "text": "Volt"}, {"id": 8, "text": "Ampere"}]""",
        },
        new() { Id = 2, QuestionType = "TRUE_FALSE", RightAnswer = "TRUE" },
        new() { Id = 3, QuestionType = "FILL_BLANK", RightAnswer = "ohm", AcceptedAnswers = """["ohm", "ohms"]""" },
    ];

    [Fact]
    public void A_question_cannot_be_skipped()
    {
        PracticeAnswer[] two = [new(1, 8, null), new(2, null, "TRUE")];
        Assert.False(TopicPaperRules.AllAnswered(Questions, two));
        Assert.False(TopicPaperRules.AllAnswered(Questions, [.. two, new(3, null, "  ")]));
        Assert.True(TopicPaperRules.AllAnswered(Questions, [.. two, new(3, null, "ohm")]));
    }

    [Fact]
    public void Every_type_is_marked()
    {
        var result = TopicPaperRules.Mark(Questions, [new(1, 7, null), new(2, null, "TRUE"), new(3, null, "Ohms")]);
        Assert.Equal((2, 3), (result.Score, result.Total));
        Assert.Equal([false, true, true], result.Results.Select(r => r.IsCorrect));
    }

    [Fact]
    public void The_student_sees_the_options() =>
        Assert.Equal("Ampere", TopicPaperRules.ForStudent(Questions)[0].Options![1].Text);
}
