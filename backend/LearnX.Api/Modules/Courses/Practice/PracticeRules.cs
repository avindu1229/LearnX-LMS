using System.Text.Json.Nodes;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Rules for practice questions: which AI questions we accept, and how answers are marked. No database, no AI.
/// </summary>
public static class PracticeRules
{
    /// <summary>The kinds of practice questions.</summary>
    public static readonly string[] Types = ["MCQ", "TRUE_FALSE", "FILL_BLANK", "SHORT_ANSWER"];

    /// <summary>Keeps only the AI questions that are complete and make sense.</summary>
    public static List<ValidQuestion> Validate(JsonObject? json, string wantedType, int count)
    {
        var all = new List<ValidQuestion>();
        foreach (var q in json?["questions"] as JsonArray ?? [])
        {
            var type = AiJson.Str(q, "type", 20)?.ToUpperInvariant();
            var text = AiJson.Str(q, "text", 1000);
            var correct = AiJson.Str(q, "correctAnswer", 1000);
            if (type is null || !Types.Contains(type) || text is null || correct is null)
                continue;
            var explanation = AiJson.Str(q, "explanation", 1000);
            var valid = type switch
            {
                "MCQ" => QuestionChecker.CheckMcq(q!, text, correct, explanation),
                "TRUE_FALSE" => QuestionChecker.CheckTrueFalse(text, correct, explanation),
                "FILL_BLANK" => QuestionChecker.CheckFillBlank(q!, text, correct, explanation),
                _ => new ValidQuestion(type, text, null, correct, null, explanation),
            };
            if (valid is not null)
                all.Add(valid);
        }
        var wanted = all.Where(q => q.Type == wantedType).ToList();
        return (wanted.Count > 0 ? wanted : all).Take(count).ToList();
    }

    /// <summary>MCQ/TF exact; FILL_BLANK trimmed, case-insensitive against accepted answers; SHORT_ANSWER = null (self-rated).</summary>
    public static bool? Mark(
        string type, string correctAnswer, IReadOnlyList<string>? accepted, string? optionId,
        string? text
    ) =>
        type switch
        {
            "MCQ" => optionId is not null && optionId.Trim() == correctAnswer,
            "TRUE_FALSE" => string.Equals(
                (text ?? optionId)?.Trim(),
                correctAnswer,
                StringComparison.OrdinalIgnoreCase
            ),
            "FILL_BLANK" => text is not null && (accepted ?? [correctAnswer]).Any(a => Normalize(a) == Normalize(text)),
            _ => null,
        };

    /// <summary>Makes two answers easy to compare: small letters, single spaces, no full stop at the end.</summary>
    private static string Normalize(string s) =>
        string.Join(' ', s.Trim().ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries)).TrimEnd('.');
}
