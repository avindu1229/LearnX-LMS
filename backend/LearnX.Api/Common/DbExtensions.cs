using Npgsql;

namespace LearnX.Api.Common;

/// <summary>Small helpers so every module can run SQL in one line. Always pass values as parameters ($1, $2 ...).</summary>
public static class DbExtensions
{
    private static NpgsqlCommand Build(NpgsqlDataSource db, string sql, object?[] args)
    {
        var command = db.CreateCommand(sql);
        foreach (var arg in args)
        {
            command.Parameters.Add(new NpgsqlParameter { Value = arg ?? DBNull.Value });
        }
        return command;
    }

    public static async Task<List<T>> QueryAsync<T>(this NpgsqlDataSource db, string sql, Func<NpgsqlDataReader, T> map, params object?[] args)
    {
        await using var command = Build(db, sql, args);
        await using var reader = await command.ExecuteReaderAsync();
        var rows = new List<T>();
        while (await reader.ReadAsync())
        {
            rows.Add(map(reader));
        }
        return rows;
    }

    public static async Task<T?> QuerySingleAsync<T>(this NpgsqlDataSource db, string sql, Func<NpgsqlDataReader, T> map, params object?[] args)
    {
        var rows = await db.QueryAsync(sql, map, args);
        return rows.Count > 0 ? rows[0] : default;
    }

    /// <summary>Runs a statement and returns the number of rows it changed.</summary>
    public static async Task<int> ExecuteAsync(this NpgsqlDataSource db, string sql, params object?[] args)
    {
        await using var command = Build(db, sql, args);
        return await command.ExecuteNonQueryAsync();
    }

    public static async Task<long> CountAsync(this NpgsqlDataSource db, string sql, params object?[] args)
    {
        await using var command = Build(db, sql, args);
        return Convert.ToInt64(await command.ExecuteScalarAsync());
    }
}

public static class ReaderExtensions
{
    public static string? GetStringOrNull(this NpgsqlDataReader r, int i) => r.IsDBNull(i) ? null : r.GetString(i);

    public static DateTimeOffset GetTime(this NpgsqlDataReader r, int i) => r.GetFieldValue<DateTimeOffset>(i);

    public static DateTimeOffset? GetTimeOrNull(this NpgsqlDataReader r, int i) => r.IsDBNull(i) ? null : r.GetFieldValue<DateTimeOffset>(i);
}
