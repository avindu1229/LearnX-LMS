using LearnX.Api.Common;
using Npgsql;

namespace LearnX.Api.Modules.Auth;

/// <summary>All SQL for the users table and the role profile tables (students, teachers, admins).</summary>
public class UserRepository(NpgsqlDataSource db)
{
    private const string Select =
        "SELECT u.id, u.full_name, u.email, u.password_hash, r.name, u.status FROM users u JOIN roles r ON r.id = u.role_id";

    private static User Read(NpgsqlDataReader r) =>
        new(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetString(4), r.GetString(5));

    private static string Normalize(string email) => email.Trim().ToLowerInvariant();

    // Fixed list, never built from user input.
    private static string ProfileTable(string role) => role switch
    {
        Roles.Student => "students",
        Roles.Teacher => "teachers",
        Roles.Admin => "admins",
        _ => throw new ArgumentException("Unknown role", nameof(role)),
    };

    /// <summary>Creates the user and its role profile in one statement. Returns null when the email is taken.</summary>
    public async Task<User?> CreateAsync(string role, string fullName, string email, string passwordHash, string status)
    {
        var id = await db.QuerySingleAsync(
            $"""
             WITH u AS (
                 INSERT INTO users (role_id, full_name, email, password_hash, status)
                 SELECT r.id, $2::text, $3::text, $4::text, $5::text FROM roles r WHERE r.name = $1::text
                 ON CONFLICT ((lower(email))) DO NOTHING
                 RETURNING id
             ), p AS (
                 INSERT INTO {ProfileTable(role)} (user_id) SELECT id FROM u RETURNING user_id
             )
             SELECT user_id FROM p
             """,
            r => r.GetInt32(0),
            role, fullName.Trim(), Normalize(email), passwordHash, status);

        return id == 0 ? null : await FindByIdAsync(id);
    }

    public Task<User?> FindByEmailAsync(string email) =>
        db.QuerySingleAsync($"{Select} WHERE lower(u.email) = $1", Read, Normalize(email));

    public Task<User?> FindByIdAsync(int id) =>
        db.QuerySingleAsync($"{Select} WHERE u.id = $1", Read, id);

    public Task<List<User>> ListAsync() =>
        db.QueryAsync($"{Select} ORDER BY u.id", Read);
}
