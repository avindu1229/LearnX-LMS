using System.Text.Json;
using System.Text.Json.Nodes;

namespace LearnX.Api.Common.Ai;

/// <summary>Writes our request in Gemini's JSON format, and reads the text out of its answer.</summary>
public static class GeminiFormat
{
    /// <summary>The JSON body Gemini expects. Gemma models do not accept a separate system instruction or JSON mode.</summary>
    public static JsonObject BuildBody(string model, AiRequest request)
    {
        var isGemma = model.StartsWith("gemma", StringComparison.OrdinalIgnoreCase);
        var userText = isGemma ? $"{request.SystemPrompt}\n\n{request.UserPrompt}" : request.UserPrompt;

        var generation = new JsonObject { ["maxOutputTokens"] = request.MaxOutputTokens, ["temperature"] = 0.4 };
        if (request.JsonOutput && !isGemma)
            generation["responseMimeType"] = "application/json";

        var body = new JsonObject
        {
            ["contents"] = new JsonArray(
                new JsonObject { ["role"] = "user", ["parts"] = new JsonArray(new JsonObject { ["text"] = userText }) }
            ),
            ["generationConfig"] = generation,
        };
        if (!isGemma)
            body["systemInstruction"] = new JsonObject
            {
                ["parts"] = new JsonArray(new JsonObject { ["text"] = request.SystemPrompt }),
            };
        return body;
    }

    /// <summary>Joins the text parts of the first answer. A blocked or empty answer → AiUnavailableException.</summary>
    public static string ReadText(JsonElement root)
    {
        if (
            !root.TryGetProperty("candidates", out var candidates)
            || candidates.GetArrayLength() == 0
            || !candidates[0].TryGetProperty("content", out var content)
            || !content.TryGetProperty("parts", out var parts)
        )
            throw new AiUnavailableException("The AI could not answer this request. Please rephrase it.");

        var text = string.Concat(
            parts
                .EnumerateArray()
                .Where(p => !(p.TryGetProperty("thought", out var t) && t.ValueKind == JsonValueKind.True))
                .Select(p => p.TryGetProperty("text", out var t) ? t.GetString() : null)
        );
        return StripCodeFence(text.Trim());
    }

    /// <summary>Some models wrap JSON in ```json fences; remove them so the caller can parse it.</summary>
    public static string StripCodeFence(string text)
    {
        if (!text.StartsWith("```"))
            return text;
        var firstLine = text.IndexOf('\n');
        var end = text.LastIndexOf("```", StringComparison.Ordinal);
        return firstLine > 0 && end > firstLine ? text[(firstLine + 1)..end].Trim() : text;
    }

    /// <summary>Reads a token count from the answer (0 when it is missing).</summary>
    public static int? ReadInt(JsonElement root, string name) =>
        root.TryGetProperty("usageMetadata", out var usage)
        && usage.TryGetProperty(name, out var v)
        && v.TryGetInt32(out var n)
            ? n
            : null;
}
