namespace LearnX.Api.Modules.Assessment;

/// <summary>Checks that a question is complete before it is saved.</summary>
public static class QuestionRules
{
    /// <summary>Checks the parts of a question that depend on its type. Returns an error message, or null if valid.</summary>
    public static string? ValidateQuestion(
        string type,
        IReadOnlyList<(string Text, bool IsCorrect)>? options,
        string? correctAnswer,
        IReadOnlyList<string>? accepted
    )
    {
        switch (type)
        {
            case "MCQ":
                if (options is null || options.Count is < 2 or > 6)
                    return "A multiple-choice question needs 2 to 6 options.";
                if (options.Count(o => o.IsCorrect) != 1)
                    return "Mark exactly one option as correct.";
                if (options.Any(o => string.IsNullOrWhiteSpace(o.Text)))
                    return "Options cannot be empty.";
                return null;
            case "TRUE_FALSE":
                return correctAnswer is "TRUE" or "FALSE" ? null : "Choose whether the answer is TRUE or FALSE.";
            case "FILL_BLANK":
                var clean = accepted?.Where(a => !string.IsNullOrWhiteSpace(a)).ToList() ?? [];
                return clean.Count is >= 1 and <= 5 && clean.All(a => a.Length <= 100)
                    ? null
                    : "Give 1 to 5 accepted answers (max 100 characters each).";
            default:
                return null;
        }
    }
}
