using LearnX.Api.Modules.Courses;

namespace LearnX.Tests.Modules;

/// <summary>What the AI tutor knows about the student, and when it shows its sources.</summary>
public class TutorRulesTests
{
    [Theory]
    [InlineData("An atom is small [1].", 1)]
    [InlineData("An atom is small.", 0)]
    [InlineData("Atoms [1] make molecules [2]. See [1].", 2)]
    [InlineData("Use the list [10, 20].", 0)]
    public void Sources_show_only_the_notes_that_are_named(string answer, int expected) =>
        Assert.Equal(expected, TutorAnswerService.LastNote(answer));

    [Fact]
    public void Lessons_line_names_open_and_closed_lessons()
    {
        var line = StudentLessons.Line("Physics", "Atoms", "Waves");
        Assert.Contains("Open lessons: Atoms.", line);
        Assert.Contains("does not have: Waves.", line);
    }

    [Fact]
    public void Lessons_line_works_without_topics() =>
        Assert.Equal("The student has the course \"Physics\". Open lessons: none yet.\n", StudentLessons.Line("Physics", null, null));
}
