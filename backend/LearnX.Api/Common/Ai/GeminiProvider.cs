using System.Net;
using System.Text.Json;

namespace LearnX.Api.Common.Ai;

/// <summary>Sends requests to Google Gemini. When the first model is busy, it tries the second one.</summary>
public sealed class GeminiProvider(AiOptions options, ILogger<GeminiProvider> logger, HttpClient http) : IAiProvider
{
    /// <summary>The address of the Gemini API.</summary>
    public const string BaseUrl = "https://generativelanguage.googleapis.com/v1beta/";

    public string Name => "gemini";

    /// <summary>Asks the main model. If it is busy, asks the second model.</summary>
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

    /// <summary>Sends one request to one model and reads the answer.</summary>
    private async Task<AiResult> CallAsync(string model, AiRequest request, bool usedFallback, CancellationToken ct)
    {
        using var message = new HttpRequestMessage(
            HttpMethod.Post, $"models/{Uri.EscapeDataString(model)}:generateContent"
        )
        {
            Content = JsonContent.Create(GeminiFormat.BuildBody(model, request)),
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
            GeminiFormat.ReadText(json.RootElement),
            model,
            usedFallback,
            GeminiFormat.ReadInt(json.RootElement, "promptTokenCount"),
            GeminiFormat.ReadInt(json.RootElement, "candidatesTokenCount")
        );
    }
}
