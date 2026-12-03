using Npgsql;

namespace LearnX.Api.Data;

public class UserStore(NpgsqlDataSource db)
{
    private const string Columns = "id, full_name, email, password_hash, role";

    public async Task EnsureSchemaAsync()
    {
        var path = Path.Combine(AppContext.BaseDirectory, "Sql", "schema.sql");
        await using var command = db.CreateCommand(await File.ReadAllTextAsync(path));
        await command.ExecuteNonQueryAsync();
    }

    /// <summary>Returns null when the email is already registered.</summary>
    public async Task<User?> CreateAsync(string fullName, string email, string passwordHash, string role)
    {
        await using var command = db.CreateCommand(
            $"""
             INSERT INTO users (full_name, email, password_hash, role)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT ((lower(email))) DO NOTHING
             RETURNING {Columns}
             """);
        command.Parameters.Add(new() { Value = fullName.Trim() });
        command.Parameters.Add(new() { Value = Normalize(email) });
        command.Parameters.Add(new() { Value = passwordHash });
        command.Parameters.Add(new() { Value = role });

        await using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? Read(reader) : null;
    }

    public async Task<User?> FindByEmailAsync(string email)
    {
        await using var command = db.CreateCommand($"SELECT {Columns} FROM users WHERE lower(email) = $1");
        command.Parameters.Add(new() { Value = Normalize(email) });

        await using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? Read(reader) : null;
    }

    public async Task<User?> FindByIdAsync(int id)
    {
        await using var command = db.CreateCommand($"SELECT {Columns} FROM users WHERE id = $1");
        command.Parameters.Add(new() { Value = id });

        await using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? Read(reader) : null;
    }

    public async Task<List<User>> ListAsync()
    {
        await using var command = db.CreateCommand($"SELECT {Columns} FROM users ORDER BY id");
        await using var reader = await command.ExecuteReaderAsync();

        var users = new List<User>();
        while (await reader.ReadAsync())
        {
            users.Add(Read(reader));
        }
        return users;
    }

    private static string Normalize(string email) => email.Trim().ToLowerInvariant();

    private static User Read(NpgsqlDataReader r) =>
        new(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetString(4));
}
