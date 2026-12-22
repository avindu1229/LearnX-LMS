using System.Text.Json;
using System.Text.Json.Nodes;
using LearnX.Api.Common.Ai;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Asks the AI for questions and turns its answer into our own question format.</summary>
public sealed class QuestionGenerator(MaterialTextReader materialTextReader, NpgsqlDataSource db, IAiService ai)
{
    /// <summary>Tells the AI the exact JSON shape we want back.</summary>
    private const string DraftRules =
        "You write exam questions for Sri Lankan school students. Use only facts from the reference text. "
        + "Reply with JSON only: {\"questions\":[{\"type\":\"MCQ|TRUE_FALSE|FILL_BLANK|SHORT_ANSWER\",\"text\":\"...\","
        + "\"options\":[{\"text\":\"...\",\"isCorrect\":true}],"
        + "\"correctAnswer\":\"TRUE|FALSE\",\"acceptedAnswers\":[\"...\"],\"modelAnswer\":\"...\",\"explanation\":\"...\",\"marks\":1}]}. "
        + "MCQ: 4 options, exactly one correct. ";

    /// <summary>Sends the topic's text and the wishes of the lecturer to the AI. Returns the raw answer.</summary>
    public async Task<string> AskAiAsync(AiQuestionsInput input, int me, string role)
    {
        var (text, _) = await materialTextReader.TextForAsync(null, input.TopicId, 8000);
        await using var conn = await db.OpenConnectionAsync();
        var topic = await conn.ExecuteScalarAsync<string>(
            "SELECT name FROM course_topics WHERE id = @TopicId",
            new { input.TopicId }
        );
        var difficulty = input.Difficulty.ToLowerInvariant();
        var type = (input.Type ?? "mixed").Replace('_', ' ').ToLowerInvariant();
        var focus = string.IsNullOrWhiteSpace(input.Focus) ? "" : $" Focus on: {input.Focus.Trim()}";
        var request = new AiRequest(
            AiFeature.QuestionDraft,
            DraftRules + AiPrompts.Language(input.Language),
            $"Write {input.Count} {difficulty} {type} questions about \"{topic}\".{focus}",
            text.Length > 0 ? text : null,
            JsonOutput: true,
            MaxOutputTokens: 3000
        );
        return (await ai.RunAsync(me, role, request)).Text;
    }

    /// <summary>Turns the AI's answer into questions. Broken ones are left out.</summary>
    public static QuestionInput? FromAi(JsonNode? q, AiQuestionsInput input)
    {
        var type = AiJson.Str(q, "type", 20)?.ToUpperInvariant();
        var text = AiJson.Str(q, "text", 4000);
        if (type is null || text is null || type is "STRUCTURED" or "ESSAY")
            return null;
        var options = (q!["options"] as JsonArray)
            ?.Select(o => new OptionInput(
                AiJson.Str(o, "text", 500) ?? "",
                o?["isCorrect"]?.GetValueKind() == JsonValueKind.True
            ))
            .ToArray();
        var accepted = (q["acceptedAnswers"] as JsonArray)
            ?.Select(a => a?.ToString() ?? "")
            .Where(a => a.Length > 0)
            .Take(5)
            .ToArray();
        var marks = decimal.TryParse(q["marks"]?.ToString(), out var m) ? Math.Clamp(m, 0.5m, 100m) : 1m;
        return new QuestionInput(
            input.TopicId,
            type,
            input.Difficulty,
            marks,
            input.Language,
            text,
            AiJson.Str(q, "explanation", 2000),
            type == "MCQ" ? options : null,
            type == "TRUE_FALSE" ? AiJson.Str(q, "correctAnswer", 5)?.ToUpperInvariant() : null,
            type == "FILL_BLANK" ? accepted ?? (AiJson.Str(q, "correctAnswer", 100) is { } c ? [c] : null) : null,
            AiJson.Str(q, "modelAnswer", 4000)
        );
    }
}
