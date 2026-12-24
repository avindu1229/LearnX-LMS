namespace LearnX.Api.Common.Ai;

// The things that can go wrong with the AI.

/// <summary>Daily AI limit used up → 429 ai_limit_reached.</summary>
public sealed class AiLimitReachedException(int limit)
    : Exception($"You have used all {limit} AI requests for today. Please try again tomorrow.");

/// <summary>AI not configured, down, too slow, or gave an unusable answer → 503 ai_unavailable.</summary>
public sealed class AiUnavailableException(
    string message = "The AI assistant is not available right now. Please try again in a few minutes."
) : Exception(message);

/// <summary>Thrown by a provider when the model is busy or out of quota (HTTP 429/503), so the fallback model is tried.</summary>
public sealed class AiProviderBusyException(string model, int status)
    : Exception($"AI model {model} answered {status}.")
{
    public int Status { get; } = status;
}
