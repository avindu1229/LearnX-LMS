using System.Text.Json;
using System.Text.Json.Nodes;

namespace LearnX.Api.Modules.Courses;

/// <summary>Reads JSON that the AI wrote. We never trust it: missing or wrong parts become null.</summary>
public static class AiJson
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

    /// <summary>Reads one text value, or an empty text.</summary>
    public static string? Str(JsonNode? node, string key, int max)
    {
        var v = node?[key] is JsonValue jv && jv.TryGetValue<string>(out var s) ? s : node?[key]?.ToString();
        if (string.IsNullOrWhiteSpace(v))
            return null;
        v = v.Trim();
        return v.Length > max ? v[..max] : v;
    }
}
