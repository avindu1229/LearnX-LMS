using System.Text.Json;

namespace LearnX.Api.Modules.Assessment;

/// <summary>General exam rules. No database.</summary>
public static class AssessmentRules
{
    /// <summary>Question types that the computer can mark.</summary>
    public static readonly string[] ObjectiveTypes = ["MCQ", "TRUE_FALSE", "FILL_BLANK"];

    /// <summary>True when the computer can mark this type.</summary>
    public static bool IsObjective(string type) => ObjectiveTypes.Contains(type);

    /// <summary>UPCOMING before the start, OPEN during the window, CLOSED after. Only SCHEDULED exams have a phase.</summary>
    public static string? Phase(string status, DateTime? startsAt, DateTime? endsAt, DateTime now) =>
        status != "SCHEDULED" || startsAt is null || endsAt is null ? null
        : now < startsAt ? "UPCOMING"
        : now < endsAt ? "OPEN"
        : "CLOSED";

    /// <summary>The score as a percentage, with 2 decimals.</summary>
    public static decimal Percentage(decimal score, decimal total) =>
        total <= 0 ? 0 : Math.Round(100m * score / total, 2);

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

    /// <summary>Reads a saved list of texts.</summary>
    public static List<string> ParseList(string? json) =>
        string.IsNullOrWhiteSpace(json) ? [] : JsonSerializer.Deserialize<List<string>>(json) ?? [];

    /// <summary>How hard a question can be.</summary>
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
