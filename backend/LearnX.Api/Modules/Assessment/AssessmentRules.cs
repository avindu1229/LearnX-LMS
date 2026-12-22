using System.Text.Json;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Pure assessment rules (no database), unit-tested in LearnX.Tests.</summary>
public static class AssessmentRules
{
    public static readonly string[] ObjectiveTypes = ["MCQ", "TRUE_FALSE", "FILL_BLANK"];

    public static bool IsObjective(string type) => ObjectiveTypes.Contains(type);

    /// <summary>UPCOMING before the start, OPEN during the window, CLOSED after. Only SCHEDULED exams have a phase.</summary>
    public static string? Phase(string status, DateTime? startsAt, DateTime? endsAt, DateTime now) =>
        status != "SCHEDULED" || startsAt is null || endsAt is null ? null
        : now < startsAt ? "UPCOMING"
        : now < endsAt ? "OPEN"
        : "CLOSED";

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

    public static string Normalize(string s) =>
        string.Join(' ', s.Trim().ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries)).TrimEnd('.');

    public static decimal Percentage(decimal score, decimal total) =>
        total <= 0 ? 0 : Math.Round(100m * score / total, 2);

    /// <summary>Integrity: "review recommended" (never "cheated") when focus losses ≥ 5, changes ≥ 3 × questions, or ≥ 30% fast answers.</summary>
    public static (string Level, List<string> Reasons) Integrity(
        int focusLosses, int answerChanges, int fastAnswers, int questions, int answered
    )
    {
        var reasons = new List<string>();
        if (focusLosses >= 5)
            reasons.Add($"Left the exam window {focusLosses} times");
        if (questions > 0 && answerChanges >= 3 * questions)
            reasons.Add($"Changed answers {answerChanges} times");
        if (answered > 0 && fastAnswers * 10 >= answered * 3)
            reasons.Add($"{fastAnswers} answers saved within 5 seconds of opening the question");
        return (reasons.Count > 0 ? "REVIEW_RECOMMENDED" : "NORMAL", reasons);
    }

    /// <summary>
    /// Counts what the integrity rule needs from one attempt's events (ordered by time):
    /// focus losses, answer changes, answers saved within 5 seconds of viewing the question, answered questions and pauses over 5 minutes.
    /// </summary>
    public static (int FocusLosses, int AnswerChanges, int FastAnswers, int Answered, int LongPauses) CountEvents(
        IEnumerable<(string Type, int? QuestionId, DateTime At)> events
    )
    {
        int focus = 0,
            changes = 0,
            fast = 0,
            pauses = 0;
        var answered = new HashSet<int>();
        var lastView = new Dictionary<int, DateTime>();
        DateTime? previous = null;
        foreach (var (type, qid, at) in events.OrderBy(e => e.At))
        {
            if (previous is { } p && at - p > TimeSpan.FromMinutes(5))
                pauses++;
            previous = at;
            switch (type)
            {
                case "FOCUS_LOST":
                    focus++;
                    break;
                case "CHANGE":
                    changes++;
                    break;
                case "VIEW" when qid is { } v:
                    lastView[v] = at;
                    break;
                case "SAVE" when qid is { } s:
                    answered.Add(s);
                    if (lastView.TryGetValue(s, out var seen) && at - seen <= TimeSpan.FromSeconds(5))
                        fast++;
                    break;
            }
        }
        return (focus, changes, fast, answered.Count, pauses);
    }

    /// <summary>Fisher–Yates shuffle with a given random source (so it can be tested).</summary>
    public static List<T> Shuffle<T>(IEnumerable<T> items, Random random)
    {
        var list = items.ToList();
        for (var i = list.Count - 1; i > 0; i--)
        {
            var j = random.Next(i + 1);
            (list[i], list[j]) = (list[j], list[i]);
        }
        return list;
    }

    public static List<string> ParseList(string? json) =>
        string.IsNullOrWhiteSpace(json) ? [] : JsonSerializer.Deserialize<List<string>>(json) ?? [];

    public static readonly string[] Levels = ["EASY", "MEDIUM", "HARD"];

    /// <summary>Turns percentages into question counts. Example: 10 questions at 50/30/20 % gives 5 easy, 3 medium, 2 hard.</summary>
    public static Dictionary<string, int> CountPerLevel(int total, IReadOnlyDictionary<string, int> percentages)
    {
        var counts = new Dictionary<string, int>();
        var left = total;
        foreach (var level in Levels)
        {
            // HARD takes what is left, so rounding never loses a question.
            var count = level == "HARD" ? left : (int)Math.Round(total * percentages.GetValueOrDefault(level) / 100m);
            count = Math.Min(count, left);
            counts[level] = count;
            left -= count;
        }
        return counts;
    }
}
