using Npgsql;

namespace LearnX.Api.Database;

/// <summary>
/// Applies the numbered files in Database/Migrations once each, in name order.
/// To change the database, add a NEW file (for example 003_add_something.sql). Never edit an applied file.
/// </summary>
public class DbMigrator(NpgsqlDataSource db, ILogger<DbMigrator> log)
{
    public async Task RunAsync()
    {
        var folder = Path.Combine(AppContext.BaseDirectory, "Database", "Migrations");

        await using var connection = await db.OpenConnectionAsync();
        // Only one API instance may migrate at a time.
        await Run(connection, null, "SELECT pg_advisory_lock(727274)");
        try
        {
            await Run(connection, null,
                "CREATE TABLE IF NOT EXISTS schema_migrations (version varchar(100) PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");

            var applied = new HashSet<string>();
            await using (var list = new NpgsqlCommand("SELECT version FROM schema_migrations", connection))
            await using (var reader = await list.ExecuteReaderAsync())
            {
                while (await reader.ReadAsync())
                {
                    applied.Add(reader.GetString(0));
                }
            }

            var files = Directory.GetFiles(folder, "*.sql").OrderBy(f => Path.GetFileName(f), StringComparer.Ordinal);
            foreach (var file in files)
            {
                var name = Path.GetFileName(file);
                if (applied.Contains(name))
                {
                    continue;
                }

                await using var transaction = await connection.BeginTransactionAsync();
                await Run(connection, transaction, await File.ReadAllTextAsync(file));
                await using (var record = new NpgsqlCommand("INSERT INTO schema_migrations (version) VALUES ($1)", connection, transaction))
                {
                    record.Parameters.Add(new NpgsqlParameter { Value = name });
                    await record.ExecuteNonQueryAsync();
                }
                await transaction.CommitAsync();
                log.LogInformation("Applied database migration {Migration}", name);
            }
        }
        finally
        {
            await Run(connection, null, "SELECT pg_advisory_unlock(727274)");
        }
    }

    private static async Task Run(NpgsqlConnection connection, NpgsqlTransaction? transaction, string sql)
    {
        await using var command = new NpgsqlCommand(sql, connection, transaction);
        await command.ExecuteNonQueryAsync();
    }
}
