namespace LearnX.Api.Common.Database;

/// <summary>
/// Runs every Sql/*.sql file once, in file-name order, and remembers which ones ran (table schema_migrations).
/// To change the database, add a new file in your module's number range, e.g. "Sql/201_material_sections.sql".
/// Never edit a file that is already merged: other members' databases have run it.
///
/// Sample data for development goes in Sql/dev/*.sql. Those files run only when SEED_DEMO_DATA=true,
/// after the real migrations and the demo accounts, each once (recorded as "dev/&lt;file&gt;").
/// </summary>
public static class DbMigrator
{
    /// <summary>Runs every new SQL file, in the order of the file names.</summary>
    public static Task MigrateAsync(NpgsqlDataSource db, string sqlFolder, ILogger logger) =>
        RunFolderAsync(db, sqlFolder, "", logger);

    /// <summary>Runs Sql/dev/*.sql (demo data). Call only when SEED_DEMO_DATA=true, after DevSeeder.</summary>
    public static Task RunDevScriptsAsync(NpgsqlDataSource db, string sqlFolder, ILogger logger)
    {
        var devFolder = Path.Combine(sqlFolder, "dev");
        return Directory.Exists(devFolder) ? RunFolderAsync(db, devFolder, "dev/", logger) : Task.CompletedTask;
    }

    /// <summary>Runs the SQL files of one folder that did not run before.</summary>
    private static async Task RunFolderAsync(NpgsqlDataSource db, string sqlFolder, string prefix, ILogger logger)
    {
        await using var conn = await db.OpenConnectionAsync();

        // Stops two backend instances from migrating at the same time.
        await conn.ExecuteAsync("SELECT pg_advisory_lock(424242)");
        try
        {
            await conn.ExecuteAsync(
                """
                CREATE TABLE IF NOT EXISTS schema_migrations (
                    file_name  varchar(200) PRIMARY KEY,
                    applied_at timestamptz NOT NULL DEFAULT now())
                """
            );

            var applied = (await conn.QueryAsync<string>("SELECT file_name FROM schema_migrations")).ToHashSet();
            var files = Directory.GetFiles(sqlFolder, "*.sql").OrderBy(Path.GetFileName, StringComparer.Ordinal);

            foreach (var file in files)
            {
                var name = prefix + Path.GetFileName(file);
                if (applied.Contains(name))
                    continue;

                await using var tx = await conn.BeginTransactionAsync();
                await conn.ExecuteAsync(await File.ReadAllTextAsync(file), transaction: tx);
                await conn.ExecuteAsync("INSERT INTO schema_migrations (file_name) VALUES (@name)", new { name }, tx);
                await tx.CommitAsync();
                logger.LogInformation("Applied migration {Migration}", name);
            }
        }
        finally
        {
            await conn.ExecuteAsync("SELECT pg_advisory_unlock(424242)");
        }
    }
}
