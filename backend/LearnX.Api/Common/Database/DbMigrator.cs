using Dapper;
using Npgsql;

namespace LearnX.Api.Common.Database;

/// <summary>
/// Runs every Sql/*.sql file once, in file-name order, and remembers which ones ran.
/// To change the database, add a new file such as "Sql/010_courses_materials.sql".
/// Never edit a file that is already merged: other members' databases have run it.
/// </summary>
public static class DbMigrator
{
    public static async Task MigrateAsync(NpgsqlDataSource db, string sqlFolder, ILogger logger)
    {
        await using var conn = await db.OpenConnectionAsync();

        // Stops two backend instances from migrating at the same time.
        await conn.ExecuteAsync("SELECT pg_advisory_lock(424242)");
        try
        {
            await conn.ExecuteAsync("""
                CREATE TABLE IF NOT EXISTS schema_migrations (
                    file_name  varchar(200) PRIMARY KEY,
                    applied_at timestamptz NOT NULL DEFAULT now())
                """);

            var applied = (await conn.QueryAsync<string>("SELECT file_name FROM schema_migrations")).ToHashSet();
            var files = Directory.GetFiles(sqlFolder, "*.sql").OrderBy(Path.GetFileName, StringComparer.Ordinal);

            foreach (var file in files)
            {
                var name = Path.GetFileName(file);
                if (applied.Contains(name)) continue;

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
