using LearnX.Api.Common.Web;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace LearnX.Api.Common.Files;

/// <summary>
/// Thrown by IFileStorage.SaveAsync when an upload breaks the rules. You do not need to catch it:
/// FileRejectedFilter turns it into 413 (too big) or 415 (wrong type) with { error, code }.
/// </summary>
public sealed class FileRejectedException(int status, string code, string message) : Exception(message)
{
    public int Status { get; } = status;
    public string Code { get; } = code;

    public static FileRejectedException TooLarge(long maxBytes) =>
        new(
            StatusCodes.Status413PayloadTooLarge,
            ErrorCodes.FileTooLarge,
            $"The file is too big. The limit is {maxBytes / (1024 * 1024)} MB."
        );

    public static FileRejectedException WrongType(IEnumerable<string> allowed) =>
        new(
            StatusCodes.Status415UnsupportedMediaType,
            ErrorCodes.FileTypeNotAllowed,
            $"This file type is not allowed. Allowed: {string.Join(", ", allowed)}."
        );

    public static FileRejectedException Empty() =>
        new(StatusCodes.Status400BadRequest, "file_empty", "The file is empty.");
}

/// <summary>Registered once in Program.cs for every controller.</summary>
public sealed class FileRejectedFilter : IExceptionFilter
{
    public void OnException(ExceptionContext context)
    {
        if (context.Exception is not FileRejectedException e)
            return;
        context.Result = new ObjectResult(new { error = e.Message, code = e.Code }) { StatusCode = e.Status };
        context.ExceptionHandled = true;
    }
}
