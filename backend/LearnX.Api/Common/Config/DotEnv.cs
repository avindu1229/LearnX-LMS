namespace LearnX.Api.Common.Config;

/// <summary>
/// For `dotnet run` on your own PC: reads the repo's .env file so you do not have to set
/// environment variables by hand. Real environment variables (Docker) always win.
/// </summary>
public static class DotEnv
{
    /// <summary>Finds the .env file and adds its values to the settings.</summary>
    public static void AddDotEnv(this WebApplicationBuilder builder)
    {
        var dir = new DirectoryInfo(builder.Environment.ContentRootPath);
        while (dir is not null && !File.Exists(Path.Combine(dir.FullName, ".env")))
            dir = dir.Parent;
        if (dir is null)
            return;

        var values = new Dictionary<string, string?>();
        foreach (var raw in File.ReadAllLines(Path.Combine(dir.FullName, ".env")))
        {
            var line = raw.Trim();
            if (line.Length == 0 || line.StartsWith('#') || !line.Contains('='))
                continue;
            var key = line[..line.IndexOf('=')].Trim();
            var value = line[(line.IndexOf('=') + 1)..].Trim().Trim('"');
            values[key] = value;
        }

        // The backend's names for the values docker-compose passes in.
        if (values.TryGetValue("POSTGRES_PASSWORD", out var pw))
            values.TryAdd("DB_PASSWORD", pw);
        if (values.TryGetValue("POSTGRES_USER", out var user))
            values.TryAdd("DB_USER", user);
        if (values.TryGetValue("POSTGRES_DB", out var name))
            values.TryAdd("DB_NAME", name);
        if (values.TryGetValue("LECTURER_SELF_REGISTRATION", out var selfReg))
            values.TryAdd("Features:LecturerSelfRegistration", selfReg);
        values.TryAdd("SMTP_HOST", "localhost");
        values.TryAdd("APP_BASE_URL", "http://localhost:5173");

        builder.Configuration.AddInMemoryCollection(
            values.Where(v => Environment.GetEnvironmentVariable(v.Key.Replace(":", "__")) is null)
        );
    }
}
