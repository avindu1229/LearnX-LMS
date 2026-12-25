namespace LearnX.Api.Modules.Assessment;

/// <summary>Turns a stored answer into words that people can read (used on the marking and result pages).</summary>
public static class AnswerText
{
    /// <summary>What the student answered. For MCQ this is the text of the chosen option.</summary>
    public static string? Given(AnswerRow a, List<OptionRow> options) =>
        a.QuestionType == "MCQ" ? options.FirstOrDefault(o => o.Id == a.SelectedOptionId)?.OptionText : a.AnswerText;

    /// <summary>The right answer, or null for written questions that have no single right answer.</summary>
    public static string? Correct(AnswerRow a, List<OptionRow> options) =>
        a.QuestionType switch
        {
            "MCQ" => options.FirstOrDefault(o => o.QuestionId == a.QuestionId && o.IsCorrect)?.OptionText,
            "TRUE_FALSE" => a.CorrectAnswer,
            "FILL_BLANK" => string.Join(" / ", AssessmentRules.ParseList(a.AcceptedAnswers)),
            _ => null,
        };
}
