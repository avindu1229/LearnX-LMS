namespace LearnX.Api.Modules.Assessment;

/// <summary>Marks MCQ, true/false and fill-in answers without a lecturer.</summary>
public static class AutoMarking
{
    /// <summary>
    /// Marks an objective answer: full marks or zero. MCQ: the chosen option is the correct one.
    /// TRUE_FALSE: same word. FILL_BLANK: trimmed, case-insensitive match with any accepted answer.
    /// Returns null for written types (the lecturer marks them).
    /// </summary>
    public static decimal? AutoMark(
        string type, decimal maxMarks, int? selectedOptionId, int? correctOptionId, string? answerText,
        string? correctAnswer, IReadOnlyList<string>? accepted
    ) =>
        type switch
        {
            "MCQ" => selectedOptionId is not null && selectedOptionId == correctOptionId ? maxMarks : 0,
            "TRUE_FALSE" => string.Equals(answerText?.Trim(), correctAnswer, StringComparison.OrdinalIgnoreCase)
                ? maxMarks
                : 0,
            "FILL_BLANK" => answerText is not null && (accepted ?? []).Any(a => Normalize(a) == Normalize(answerText))
                ? maxMarks
                : 0,
            _ => null,
        };

    /// <summary>Makes two answers easy to compare.</summary>
    public static string Normalize(string s) =>
        string.Join(' ', s.Trim().ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries)).TrimEnd('.');
}
