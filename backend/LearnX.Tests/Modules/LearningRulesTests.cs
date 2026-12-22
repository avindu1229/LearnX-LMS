using System.Text.Json.Nodes;
using LearnX.Api.Modules.Courses;

namespace LearnX.Tests.Modules;

/// <summary>Module 2 rules: AI practice checking, flashcard spacing, material text splitting and search words.</summary>
public class LearningRulesTests
{
    [Fact]
    public void Practice_validation_drops_broken_AI_questions()
    {
        var json = JsonNode
            .Parse(
                """
                {"questions":[
                  {"type":"MCQ","text":"Q1","options":[{"text":"A"},{"text":"B"}],"correctAnswer":"2"},
                  {"type":"MCQ","text":"Q2","options":[{"text":"A"}],"correctAnswer":"1"},
                  {"type":"TRUE_FALSE","text":"Q3","correctAnswer":"maybe"},
                  {"type":"MCQ","text":"Q4","options":[{"text":"Red"},{"text":"Blue"}],"correctAnswer":"blue"}
                ]}
                """
            )!
            .AsObject();
        var valid = PracticeRules.Validate(json, "MCQ", 10);
        Assert.Equal(2, valid.Count);
        Assert.Equal("2", valid[0].CorrectAnswer);
        Assert.Equal("2", valid[1].CorrectAnswer); // option text "blue" → option 2
    }

    [Theory]
    [InlineData("MCQ", "2", null, "2", null, true)]
    [InlineData("MCQ", "2", null, "1", null, false)]
    [InlineData("TRUE_FALSE", "TRUE", null, null, "true", true)]
    [InlineData("FILL_BLANK", "chlorophyll", "chlorophyll", null, "  Chlorophyll. ", true)]
    [InlineData("FILL_BLANK", "chlorophyll", "chlorophyll", null, "glucose", false)]
    public void Practice_marking(
        string type, string correct, string? accepted, string? optionId, string? text, bool expected
    )
    {
        Assert.Equal(expected, PracticeRules.Mark(type, correct, accepted is null ? null : [accepted], optionId, text));
    }

    [Fact]
    public void Short_answers_are_not_auto_marked() =>
        Assert.Null(PracticeRules.Mark("SHORT_ANSWER", "x", null, null, "anything"));

    [Fact]
    public void Leitner_moves_cards_between_boxes()
    {
        var now = new DateTime(2026, 12, 17, 8, 0, 0, DateTimeKind.Utc);
        Assert.Equal((1, now.AddDays(1)), Leitner.Next(0, "GOOD", now));
        Assert.Equal((4, now.AddDays(14)), Leitner.Next(3, "EASY", now));
        Assert.Equal((0, now.AddMinutes(10)), Leitner.Next(3, "AGAIN", now));
        Assert.Equal((2, now.AddDays(3)), Leitner.Next(3, "HARD", now));
    }

    [Fact]
    public void Long_text_is_split_into_sections_without_losing_words()
    {
        var text = string.Join(". ", Enumerable.Range(1, 400).Select(i => $"Sentence number {i}"));
        var parts = TextExtractor.Split(3, text);
        Assert.True(parts.Count > 1);
        Assert.All(parts, p => Assert.True(p.Text.Length <= TextExtractor.SectionChars));
        Assert.All(parts, p => Assert.Equal(3, p.PageNumber));
        Assert.Contains("Sentence number 400", parts[^1].Text);
    }

    [Fact]
    public void Search_query_uses_only_words()
    {
        Assert.Equal("what | photosynthesis", CourseSearch.ToQuery("What is photosynthesis?!"));
        Assert.Null(CourseSearch.ToQuery("a ? !"));
        Assert.DoesNotContain("'", CourseSearch.ToQuery("drop'; table--") ?? "");
    }
}
