using System.Text.Json.Nodes;

namespace LearnX.Api.Modules.Courses;

/// <summary>Checks one AI question of each type. A question with a wrong shape is not used.</summary>
public static class QuestionChecker
{
    /// <summary>MCQ needs 2 to 6 options. The AI gives the right one as an option number (from 1) or as its text.</summary>
    public static ValidQuestion? CheckMcq(JsonNode q, string text, string correct, string? explanation)
    {
        var options = (q["options"] as JsonArray ?? [])
            .Select((o, i) => (Id: i + 1, Text: AiJson.Str(o, "text", 300) ?? ""))
            .Where(o => o.Text.Length > 0)
            .ToList();
        var correctIndex = int.TryParse(correct, out var number)
            ? number
            : options.FindIndex(o => o.Text.Equals(correct, StringComparison.OrdinalIgnoreCase)) + 1;
        if (options.Count is < 2 or > 6 || correctIndex < 1 || correctIndex > options.Count)
            return null;
        return new("MCQ", text, options, correctIndex.ToString(), null, explanation);
    }

    /// <summary>The answer must be exactly TRUE or FALSE.</summary>
    public static ValidQuestion? CheckTrueFalse(string text, string correct, string? explanation)
    {
        var answer = correct.ToUpperInvariant();
        return answer is "TRUE" or "FALSE" ? new("TRUE_FALSE", text, null, answer, null, explanation) : null;
    }

    /// <summary>Keeps up to 5 accepted answers. The correct answer is always one of them.</summary>
    public static ValidQuestion CheckFillBlank(JsonNode q, string text, string correct, string? explanation)
    {
        var accepted = (q["acceptedAnswers"] as JsonArray ?? [])
            .Select(a => a?.ToString().Trim() ?? "")
            .Where(a => a.Length is > 0 and <= 100)
            .ToList();
        if (!accepted.Contains(correct, StringComparer.OrdinalIgnoreCase))
            accepted.Insert(0, correct);
        return new("FILL_BLANK", text, null, correct, accepted.Take(5).ToList(), explanation);
    }
}
