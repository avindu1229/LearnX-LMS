using LearnX.Api.Common.Database;

namespace LearnX.Api.Startup;

/// <summary>Connects to PostgreSQL and prepares the tables.</summary>
public static class DatabaseSetup
{
    /// <summary>Reads the connection settings from the environment (.env) and opens a connection pool.</summary>
    public static void AddDatabase(this WebApplicationBuilder builder)
    {
        // full_name in the database becomes FullName in C#.
        DefaultTypeMap.MatchNamesWithUnderscores = true;

        var config = builder.Configuration;
        var fromParts = new NpgsqlConnectionStringBuilder
        {
            Host = config["DB_HOST"] ?? "localhost",
            Port = int.Parse(config["DB_PORT"] ?? "5432"),
            Database = config["DB_NAME"] ?? "learnx",
            Username = config["DB_USER"] ?? "learnx",
            Password = config["DB_PASSWORD"],
        };
        var connection = config.GetConnectionString("Default") ?? fromParts.ConnectionString;
        builder.Services.AddSingleton(NpgsqlDataSource.Create(connection));
    }

    /// <summary>Runs new SQL files, creates the first admin, and adds demo data when SEED_DEMO_DATA=true.</summary>
    public static async Task PrepareDatabaseAsync(this WebApplication app)
    {
        var db = app.Services.GetRequiredService<NpgsqlDataSource>();
        var sqlFolder = Path.Combine(AppContext.BaseDirectory, "Sql");

        await DbMigrator.MigrateAsync(db, sqlFolder, app.Logger);
        await DevSeeder.SeedAsync(app.Services, app.Configuration, app.Logger);
        if (app.Configuration.GetValue<bool>("SEED_DEMO_DATA"))
            await DbMigrator.RunDevScriptsAsync(db, sqlFolder, app.Logger);
    }
}
