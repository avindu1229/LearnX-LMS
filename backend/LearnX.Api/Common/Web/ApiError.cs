using Microsoft.AspNetCore.Mvc;

namespace LearnX.Api.Common.Web;

/// <summary>
/// Error bodies are always { "error": "message" } so the frontend can show them.
///     return this.Error(409, "This email is already registered.");
/// </summary>
public static class ApiError
{
    public static ObjectResult Error(this ControllerBase controller, int status, string message) =>
        controller.StatusCode(status, new { error = message });
}
