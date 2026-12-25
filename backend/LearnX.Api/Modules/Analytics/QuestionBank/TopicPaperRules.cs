using System.Text.Json;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Shows and marks a topic paper. Only rules: no database and no AI.</summary>
public static class TopicPaperRules
{
    /// <summary>The questions for the browser, without the right answers.</summary>
    public static List<PaperQuestion> ForStudent(IEnumerable<BankQuestion> questions) =>
        questions
            .Select(q => new PaperQuestion(q.Id, q.QuestionType, q.QuestionText, Read<List<BankOption>>(q.Options)))
            .ToList();

    /// <summary>True when every question has an answer. No question can be skipped.</summary>
    public static bool AllAnswered(IEnumerable<BankQuestion> questions, PracticeAnswer[] answers) =>
        questions.All(q => answers.Any(a =>
            a.QuestionId == q.Id && (q.QuestionType == "MCQ" ? a.OptionId is not null : !string.IsNullOrWhiteSpace(a.Text))
        ));

    /// <summary>Marks every answer with the same rules as the practice questions.</summary>
    public static PaperResult Mark(IEnumerable<BankQuestion> questions, PracticeAnswer[] answers)
    {
        var marks = new List<PaperMark>();
        foreach (var q in questions)
        {
            var answer = answers.First(a => a.QuestionId == q.Id);
            var accepted = Read<List<string>>(q.AcceptedAnswers);
            var right = PracticeRules.Mark(
                q.QuestionType, q.RightAnswer, accepted, answer.OptionId?.ToString(), answer.Text
            );
            marks.Add(new PaperMark(q.Id, right == true, q.RightAnswer, q.Explanation));
        }
        return new PaperResult(marks.Count(m => m.IsCorrect), marks.Count, marks);
    }

    /// <summary>Reads a JSON column. An empty column stays empty.</summary>
    private static T? Read<T>(string? json) where T : class =>
        json is null ? null : JsonSerializer.Deserialize<T>(json, JsonSerializerOptions.Web);
}
