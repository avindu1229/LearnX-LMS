using LearnX.Api.Modules.Assessment;

namespace LearnX.Tests.Modules;

/// <summary>Module 3 rules: question checks, automatic marking, exam phase, integrity and shuffling.</summary>
public class AssessmentRulesTests
{
    [Fact]
    public void Mcq_needs_exactly_one_correct_option()
    {
        Assert.Null(QuestionRules.ValidateQuestion("MCQ", [("A", true), ("B", false)], null, null));
        Assert.NotNull(QuestionRules.ValidateQuestion("MCQ", [("A", true), ("B", true)], null, null));
        Assert.NotNull(QuestionRules.ValidateQuestion("MCQ", [("A", true)], null, null));
        Assert.NotNull(QuestionRules.ValidateQuestion("TRUE_FALSE", null, "YES", null));
        Assert.NotNull(QuestionRules.ValidateQuestion("FILL_BLANK", null, null, ["", " "]));
        Assert.Null(QuestionRules.ValidateQuestion("ESSAY", null, null, null));
    }

    [Fact]
    public void Objective_answers_get_full_marks_or_zero()
    {
        Assert.Equal(2m, AutoMarking.AutoMark("MCQ", 2, 7, 7, null, null, null));
        Assert.Equal(0m, AutoMarking.AutoMark("MCQ", 2, 8, 7, null, null, null));
        Assert.Equal(0m, AutoMarking.AutoMark("MCQ", 2, null, 7, null, null, null));
        Assert.Equal(1m, AutoMarking.AutoMark("TRUE_FALSE", 1, null, null, "true", "TRUE", null));
        Assert.Equal(1m, AutoMarking.AutoMark("FILL_BLANK", 1, null, null, "  Newton. ", null, ["newton", "N"]));
        Assert.Equal(0m, AutoMarking.AutoMark("FILL_BLANK", 1, null, null, "joule", null, ["newton"]));
        Assert.Null(AutoMarking.AutoMark("ESSAY", 10, null, null, "text", null, null));
    }

    [Fact]
    public void Exam_phase_comes_from_the_clock()
    {
        var start = new DateTime(2026, 12, 20, 9, 0, 0, DateTimeKind.Utc);
        var end = start.AddHours(1);
        Assert.Equal("UPCOMING", AssessmentRules.Phase("SCHEDULED", start, end, start.AddMinutes(-1)));
        Assert.Equal("OPEN", AssessmentRules.Phase("SCHEDULED", start, end, start));
        Assert.Equal("CLOSED", AssessmentRules.Phase("SCHEDULED", start, end, end));
        Assert.Null(AssessmentRules.Phase("DRAFT", start, end, start));
    }

    [Fact]
    public void Integrity_says_review_recommended_never_cheated()
    {
        Assert.Equal("NORMAL", IntegrityRules.Integrity(1, 2, 0, 10, 10).Level);
        var (level, reasons) = IntegrityRules.Integrity(5, 0, 0, 10, 10);
        Assert.Equal("REVIEW_RECOMMENDED", level);
        Assert.Single(reasons);
        Assert.Equal("REVIEW_RECOMMENDED", IntegrityRules.Integrity(0, 30, 0, 10, 10).Level);
        Assert.Equal("REVIEW_RECOMMENDED", IntegrityRules.Integrity(0, 0, 3, 10, 10).Level);
        Assert.DoesNotContain(reasons, r => r.Contains("cheat", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public void Event_counting_finds_fast_answers_and_long_pauses()
    {
        var t = new DateTime(2026, 12, 20, 9, 0, 0, DateTimeKind.Utc);
        var c = IntegrityRules.CountEvents([
            ("START", null, t),
            ("VIEW", 1, t.AddSeconds(1)),
            ("SAVE", 1, t.AddSeconds(3)),
            ("VIEW", 2, t.AddSeconds(10)),
            ("SAVE", 2, t.AddSeconds(60)),
            ("CHANGE", 2, t.AddSeconds(70)),
            ("FOCUS_LOST", null, t.AddSeconds(80)),
            ("FOCUS_BACK", null, t.AddMinutes(10)),
        ]);
        Assert.Equal(1, c.FastAnswers);
        Assert.Equal(2, c.Answered);
        Assert.Equal(1, c.AnswerChanges);
        Assert.Equal(1, c.FocusLosses);
        Assert.Equal(1, c.LongPauses);
    }

    [Fact]
    public void Shuffle_keeps_every_item()
    {
        var items = Enumerable.Range(1, 20).ToList();
        var shuffled = AssessmentRules.Shuffle(items, new Random(42));
        Assert.Equal(items.Order(), shuffled.Order());
        Assert.NotEqual(items, shuffled);
        Assert.Equal(71.43m, AssessmentRules.Percentage(5, 7));
    }
}
