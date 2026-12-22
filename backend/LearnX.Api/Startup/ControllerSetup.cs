using LearnX.Api.Common.Ai;
using LearnX.Api.Common.Files;

namespace LearnX.Api.Startup;

/// <summary>Controllers, and the error answers. An error always looks like { "error": "..." }.</summary>
public static class ControllerSetup
{
    /// <summary>Adds the controllers and Swagger (the test page of the API).</summary>
    public static void AddControllersWithErrors(this WebApplicationBuilder builder)
    {
        builder
            .Services.AddControllers(options =>
            {
                options.Filters.Add<FileRejectedFilter>(); // bad upload gives 413 or 415
                options.Filters.Add<AiExceptionFilter>(); // AI limit gives 429, AI not working gives 503
            })
            .ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = InvalidInput);
        builder.Services.AddEndpointsApiExplorer();
        builder.Services.AddSwaggerGen();
    }

    /// <summary>When a form is not filled in correctly: the first message, and all messages by field.</summary>
    private static BadRequestObjectResult InvalidInput(ActionContext context)
    {
        var errors = context
            .ModelState.Where(e => e.Value?.Errors.Count > 0)
            .ToDictionary(e => e.Key, e => e.Value!.Errors.Select(x => x.ErrorMessage).ToArray());
        var first = errors.Values.SelectMany(x => x).FirstOrDefault(x => x.Length > 0) ?? "Invalid request.";
        return new BadRequestObjectResult(new { error = first, errors });
    }

    /// <summary>If something unexpected happens, the browser gets a friendly message and no technical details.</summary>
    public static void UseSafeErrors(this WebApplication app) =>
        app.UseExceptionHandler(error =>
            error.Run(async http =>
            {
                http.Response.StatusCode = StatusCodes.Status500InternalServerError;
                await http.Response.WriteAsJsonAsync(new { error = "Something went wrong. Please try again." });
            })
        );
}
