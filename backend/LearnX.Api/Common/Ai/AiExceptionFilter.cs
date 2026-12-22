using Microsoft.AspNetCore.Mvc.Filters;

namespace LearnX.Api.Common.Ai;

/// <summary>
/// Turns AI errors into the agreed responses (registered once in Startup/ControllerSetup.cs):
///   AiLimitReachedException → 429 { error, code: "ai_limit_reached" }
///   AiUnavailableException  → 503 { error, code: "ai_unavailable" }
/// </summary>
public sealed class AiExceptionFilter : IExceptionFilter
{
    /// <summary>Turns AI errors into a clear answer for the user.</summary>
    public void OnException(ExceptionContext context)
    {
        (int Status, string Code)? map = context.Exception switch
        {
            AiLimitReachedException => (StatusCodes.Status429TooManyRequests, ErrorCodes.AiLimitReached),
            AiUnavailableException => (StatusCodes.Status503ServiceUnavailable, ErrorCodes.AiUnavailable),
            _ => null,
        };
        if (map is not { } m)
            return;
        context.Result = new ObjectResult(new { error = context.Exception.Message, code = m.Code })
        {
            StatusCode = m.Status,
        };
        context.ExceptionHandled = true;
    }
}
