namespace LearnX.Api.Common.Web;

/// <summary>
/// Error bodies are always { "error": "message" } (plus an optional "code") so the frontend can show them.
///     return this.Error(409, "This email is already registered.");
///     return this.Error(409, "This topic still has materials.", ErrorCodes.InUse);
/// </summary>
public static class ApiError
{
    /// <summary>Answers with an error message, for example: return this.Error(404, "Course not found.");</summary>
    public static ObjectResult Error(this ControllerBase controller, int status, string message) =>
        controller.StatusCode(status, new { error = message });

    public static ObjectResult Error(this ControllerBase controller, int status, string message, string code) =>
        controller.StatusCode(status, new { error = message, code });
}

/// <summary>Machine-readable error codes from API_CONTRACT.md §1.5 (snake_case). Use these, never typed strings.</summary>
public static class ErrorCodes
{
    public const string NotEnrolled = "not_enrolled";
    public const string PasswordChangeRequired = "password_change_required";
    public const string InvalidState = "invalid_state";
    public const string Duplicate = "duplicate";
    public const string InUse = "in_use";
    public const string AttemptClosed = "attempt_closed";
    public const string FileTooLarge = "file_too_large";
    public const string FileTypeNotAllowed = "file_type_not_allowed";
    public const string RateLimited = "rate_limited";
    public const string AiLimitReached = "ai_limit_reached";
    public const string AiUnavailable = "ai_unavailable";
}
