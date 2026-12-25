using Microsoft.AspNetCore.Mvc.Filters;

namespace LearnX.Api.Common.Files;

/// <summary>Registered once in Startup/ControllerSetup.cs for every controller.</summary>
public sealed class FileRejectedFilter : IExceptionFilter
{
    /// <summary>Turns a refused upload into a clear error message.</summary>
    public void OnException(ExceptionContext context)
    {
        if (context.Exception is not FileRejectedException e)
            return;
        context.Result = new ObjectResult(new { error = e.Message, code = e.Code }) { StatusCode = e.Status };
        context.ExceptionHandled = true;
    }
}
