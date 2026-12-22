namespace LearnX.Api.Modules.Identity;

/// <summary>Adds one row to the users table. Student and lecturer accounts both use it.</summary>
public static class UserInsert
{
    /// <summary>Adds the user and returns the new id.</summary>
    public static Task<int> InsertUserAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, string fullName, string email, string hash,
        string role, string status, bool mustChangePassword
    ) =>
        conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO users (full_name, email, password_hash, role, status, must_change_password)
            VALUES (@fullName, @email, @hash, @role, @status, @mustChangePassword)
            RETURNING id
            """,
            new { fullName = fullName.Trim(), email = email.Trim(), hash, role, status, mustChangePassword },
            tx
        );
}
