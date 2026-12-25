namespace LearnX.Api.Common.Ai;

/// <summary>Chooses the AI: real Gemini, or the mock when there is no key.</summary>
public static class AiSetup
{
    /// <summary>Registers the AI services. Mock when there is no key, otherwise Gemini.</summary>
    public static IServiceCollection AddLearnXAi(this IServiceCollection services, IConfiguration config)
    {
        var options = AiOptions.FromConfig(config);
        services.AddSingleton(options);
        if (options.UseMock)
            services.AddSingleton<IAiProvider, MockAiProvider>();
        else
            services.AddHttpClient<IAiProvider, GeminiProvider>(http =>
            {
                http.BaseAddress = new Uri(GeminiProvider.BaseUrl);
                http.Timeout = TimeSpan.FromSeconds(options.TimeoutSeconds + 5);
            });
        services.AddScoped<AiUsageLog>();
        services.AddScoped<IAiService, AiService>();
        return services;
    }
}
