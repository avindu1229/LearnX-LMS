using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Dapper;
using Npgsql;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// System prompts for every M2 AI feature. Rules only: never user text, document text or personal data.
/// The student is always "the student"; course text goes in ReferenceText (AiService wraps it in &lt;reference&gt;).
/// </summary>
public static class AiPrompts
{
    private const string Base =
        "You are LearnX, a friendly tutor for Sri Lankan school students (O/L and A/L level). "
        + "Use short sentences and simple words. Be accurate; if you are not sure, say so. "
        + "Never ask for or mention personal information. Do not help with cheating in exams.";

    public static string Language(string lang) =>
        lang switch
        {
            "SI" =>
                "Answer in Sinhala (සිංහල), using Sinhala script. Keep technical terms in English in brackets when helpful.",
            "BI" =>
                "Answer in Singlish: Sinhala written with English letters mixed with English terms, the way Sri Lankan students chat.",
            _ => "Answer in clear, simple English.",
        };

    public static string Tutor(string lang) =>
        $"{Base}\nExplain step by step with a small example. Use Markdown bullet points where helpful. Keep answers under 250 words.\n{Language(lang)}";

    public static string AskCourse(string lang) =>
        $"{Base}\nAnswer ONLY from the numbered reference sections. Cite the sections you used like [1] or [2]. "
        + $"If the answer is not in the references, say clearly that it is not in the course materials, then give one short general hint.\n{Language(lang)}";

    public static string Summary(string length, string lang) =>
        $"{Base}\nSummarise the reference text for revision. Length: "
        + (
            length == "SHORT" ? "3 to 5 bullet points."
            : length == "MEDIUM" ? "a short paragraph and 5 to 8 bullet points."
            : "a detailed revision note with headings, key terms and an example."
        )
        + $" Use Markdown. Only use facts from the reference.\n{Language(lang)}";

    public static string Practice(string lang) =>
        $"{Base}\nWrite practice questions based on the reference text. Reply with JSON only, in this exact shape: "
        + "{\"questions\":[{\"type\":\"MCQ|TRUE_FALSE|FILL_BLANK|SHORT_ANSWER\",\"text\":\"...\",\"options\":[{\"id\":1,\"text\":\"...\"}],\"correctAnswer\":\"option id for MCQ, TRUE or FALSE, the word for FILL_BLANK, a model answer for SHORT_ANSWER\",\"acceptedAnswers\":[\"...\"],\"explanation\":\"...\"}]}. "
        + "MCQ has 4 options with ids 1-4 and exactly one correct. FILL_BLANK uses ____ for the blank. "
        + Language(lang);

    public static string Flashcards(string lang) =>
        $"{Base}\nMake revision flashcards from the reference text. Reply with JSON only: {{\"cards\":[{{\"front\":\"question or term (max 200 chars)\",\"back\":\"answer (max 600 chars)\"}}]}}. "
        + Language(lang);
}

/// <summary>A piece of course material that matched a question, shown to the student as a source.</summary>
public sealed record SourceDto(int MaterialId, string MaterialTitle, int SectionId, int? PageNumber, string Snippet);

/// <summary>Search inside a course's PUBLISHED materials (PostgreSQL full-text search, "simple" so Sinhala works too).</summary>
public sealed partial class CourseSearch(NpgsqlDataSource db)
{
    public sealed class Hit
    {
        public int SectionId { get; init; }
        public int MaterialId { get; init; }
        public string MaterialTitle { get; init; } = "";
        public int? PageNumber { get; init; }
        public string SectionText { get; init; } = "";
    }

    /// <summary>Words of the question as an OR query: "what is photosynthesis" → what | is | photosynthesis.</summary>
    public static string? ToQuery(string text)
    {
        var words = WordRegex()
            .Matches(text.ToLowerInvariant())
            .Select(m => m.Value)
            .Where(w => w.Length > 2)
            .Distinct()
            .Take(20)
            .ToList();
        return words.Count == 0 ? null : string.Join(" | ", words);
    }

    public async Task<IReadOnlyList<Hit>> SearchAsync(int courseId, string question, int? topicId, int max = 5)
    {
        var q = ToQuery(question);
        if (q is null)
            return [];
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<Hit>(
                """
                SELECT s.id AS section_id, s.material_id, m.title AS material_title, s.page_number, s.section_text
                FROM material_sections s
                JOIN course_materials m ON m.id = s.material_id AND m.status = 'PUBLISHED'
                WHERE s.course_id = @courseId AND (@topicId::int IS NULL OR s.topic_id = @topicId)
                  AND s.search_vector @@ to_tsquery('simple', @q)
                ORDER BY ts_rank(s.search_vector, to_tsquery('simple', @q)) DESC
                LIMIT @max
                """,
                new { courseId, topicId, q, max }
            )
        ).AsList();
    }

    /// <summary>All text of one material or one topic (published only), up to maxChars, for summaries and practice.</summary>
    public async Task<(string Text, IReadOnlyList<Hit> Sections)> TextForAsync(
        int? materialId, int? topicId, int maxChars = 12_000
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = (
            await conn.QueryAsync<Hit>(
                """
                SELECT s.id AS section_id, s.material_id, m.title AS material_title, s.page_number, s.section_text
                FROM material_sections s
                JOIN course_materials m ON m.id = s.material_id AND m.status = 'PUBLISHED'
                WHERE (@materialId::int IS NOT NULL AND s.material_id = @materialId) OR (@materialId::int IS NULL AND s.topic_id = @topicId)
                ORDER BY s.material_id, s.section_no
                """,
                new { materialId, topicId }
            )
        ).AsList();
        var used = new List<Hit>();
        var total = 0;
        foreach (var r in rows)
        {
            if (total + r.SectionText.Length > maxChars && used.Count > 0)
                break;
            used.Add(r);
            total += r.SectionText.Length;
        }
        return (string.Join("\n\n", used.Select(r => r.SectionText)), used);
    }

    public static string Numbered(IReadOnlyList<Hit> hits) =>
        string.Join(
            "\n\n",
            hits.Select(
                (h, i) =>
                    $"[{i + 1}] ({h.MaterialTitle}{(h.PageNumber is int p ? $", page {p}" : "")})\n{h.SectionText}"
            )
        );

    public static SourceDto ToSource(Hit h) =>
        new(
            h.MaterialId,
            h.MaterialTitle,
            h.SectionId,
            h.PageNumber,
            h.SectionText.Length > 300 ? h.SectionText[..297] + "..." : h.SectionText
        );

    [GeneratedRegex(@"[\p{L}\p{M}\p{N}]+")]
    private static partial Regex WordRegex();
}

/// <summary>Reads and checks JSON that the AI returned. AI output is never trusted: bad items are dropped.</summary>
public static partial class AiJson
{
    /// <summary>Finds the JSON object in an answer (models sometimes wrap it in ```json fences).</summary>
    public static JsonObject? Parse(string text)
    {
        var start = text.IndexOf('{');
        var end = text.LastIndexOf('}');
        if (start < 0 || end <= start)
            return null;
        try
        {
            return JsonNode.Parse(text[start..(end + 1)]) as JsonObject;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    public static string? Str(JsonNode? node, string key, int max)
    {
        var v = node?[key] is JsonValue jv && jv.TryGetValue<string>(out var s) ? s : node?[key]?.ToString();
        if (string.IsNullOrWhiteSpace(v))
            return null;
        v = v.Trim();
        return v.Length > max ? v[..max] : v;
    }
}

/// <summary>A practice question after validation, ready to save.</summary>
public sealed record ValidQuestion(
    string Type,
    string Text,
    IReadOnlyList<(int Id, string Text)>? Options,
    string CorrectAnswer,
    IReadOnlyList<string>? Accepted,
    string? Explanation
);

/// <summary>Pure rules for M2 practice: validating AI questions and marking answers (unit-tested, no database).</summary>
public static class PracticeRules
{
    public static readonly string[] Types = ["MCQ", "TRUE_FALSE", "FILL_BLANK", "SHORT_ANSWER"];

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
                "MCQ" => CheckMcq(q!, text, correct, explanation),
                "TRUE_FALSE" => CheckTrueFalse(text, correct, explanation),
                "FILL_BLANK" => CheckFillBlank(q!, text, correct, explanation),
                _ => new ValidQuestion(type, text, null, correct, null, explanation),
            };
            if (valid is not null)
                all.Add(valid);
        }
        var wanted = all.Where(q => q.Type == wantedType).ToList();
        return (wanted.Count > 0 ? wanted : all).Take(count).ToList();
    }

    /// <summary>MCQ needs 2 to 6 options. The AI gives the right one as an option number (from 1) or as its text.</summary>
    private static ValidQuestion? CheckMcq(JsonNode q, string text, string correct, string? explanation)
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
    private static ValidQuestion? CheckTrueFalse(string text, string correct, string? explanation)
    {
        var answer = correct.ToUpperInvariant();
        return answer is "TRUE" or "FALSE" ? new("TRUE_FALSE", text, null, answer, null, explanation) : null;
    }

    /// <summary>Keeps up to 5 accepted answers. The correct answer is always one of them.</summary>
    private static ValidQuestion CheckFillBlank(JsonNode q, string text, string correct, string? explanation)
    {
        var accepted = (q["acceptedAnswers"] as JsonArray ?? [])
            .Select(a => a?.ToString().Trim() ?? "")
            .Where(a => a.Length is > 0 and <= 100)
            .ToList();
        if (!accepted.Contains(correct, StringComparer.OrdinalIgnoreCase))
            accepted.Insert(0, correct);
        return new("FILL_BLANK", text, null, correct, accepted.Take(5).ToList(), explanation);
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

    private static string Normalize(string s) =>
        string.Join(' ', s.Trim().ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries)).TrimEnd('.');
}

/// <summary>Leitner boxes for flashcards: box 0..4 → next review after 0, 1, 3, 7, 14 days.</summary>
public static class Leitner
{
    public static readonly int[] Days = [0, 1, 3, 7, 14];

    public static (int Box, DateTime NextDue) Next(int box, string rating, DateTime now)
    {
        var newBox = rating switch
        {
            "AGAIN" => 0,
            "HARD" => Math.Max(box - 1, 0),
            "GOOD" => Math.Min(box + 1, 4),
            "EASY" => Math.Min(box + 2, 4),
            _ => box,
        };
        var due = rating == "AGAIN" ? now.AddMinutes(10) : now.AddDays(Days[newBox] == 0 ? 1 : Days[newBox]);
        return (newBox, due);
    }
}
