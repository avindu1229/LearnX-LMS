using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace LearnX.Api.Common.Ai;

/// <summary>
/// Calls Google's Gemini API (generateContent). The API key goes in a header, never in the URL or logs.
/// If the main model is busy or out of free quota (429/503), the fallback model is tried once.
/// Docs: https://ai.google.dev/api/generate-content
/// </summary>
public sealed class GeminiProvider(HttpClient http, AiOptions options, ILogger<GeminiProvider> logger) : IAiProvider
{
    public const string BaseUrl = "https://generativelanguage.googleapis.com/v1beta/";

    public string Name => "gemini";

    public async Task<AiResult> GenerateAsync(AiRequest request, CancellationToken ct = default)
    {
        try
        {
            return await CallAsync(options.Model, request, false, ct);
        }
        catch (AiProviderBusyException e)
            when (options.FallbackModel is { Length: > 0 } fallback && fallback != options.Model)
        {
            logger.LogInformation("Gemini model busy ({Status}); trying the fallback model", e.Status);
            return await CallAsync(fallback, request, true, ct);
        }
    }

    private async Task<AiResult> CallAsync(string model, AiRequest request, bool usedFallback, CancellationToken ct)
    {
        using var message = new HttpRequestMessage(
            HttpMethod.Post, $"models/{Uri.EscapeDataString(model)}:generateContent"
        )
        {
            Content = JsonContent.Create(BuildBody(model, request)),
        };
        message.Headers.Add("x-goog-api-key", options.ApiKey);

        using var response = await http.SendAsync(message, ct);
        if (
            response.StatusCode
            is HttpStatusCode.TooManyRequests
                or HttpStatusCode.ServiceUnavailable
                or HttpStatusCode.InternalServerError
        )
            throw new AiProviderBusyException(model, (int)response.StatusCode);
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Gemini answered {Status} for model {Model}", (int)response.StatusCode, model);
            throw new AiUnavailableException();
        }

        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
        return new AiResult(
            ReadText(json.RootElement),
            model,
            usedFallback,
            ReadInt(json.RootElement, "promptTokenCount"),
            ReadInt(json.RootElement, "candidatesTokenCount")
        );
    }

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

    private static int? ReadInt(JsonElement root, string name) =>
        root.TryGetProperty("usageMetadata", out var usage)
        && usage.TryGetProperty(name, out var v)
        && v.TryGetInt32(out var n)
            ? n
            : null;
}
