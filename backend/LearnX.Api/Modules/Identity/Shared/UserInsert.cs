namespace LearnX.Api.Modules.Identity;

/// <summary>Adds one row to the users table. Student and lecturer accounts both use it.</summary>
public static class UserInsert
{
    /// <summary>Adds the user and returns the new id.</summary>
    public static Task<int> InsertUserAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, string fullName, string email, string? phone,
        string hash, string role, string status, bool mustChangePassword
    ) =>
        conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO users (full_name, email, phone, password_hash, role, status, must_change_password)
            VALUES (@fullName, @email, @phone, @hash, @role, @status, @mustChangePassword)
            RETURNING id
            """,
            new
            {
                fullName = fullName.Trim(),
                email = email.Trim(),
                phone = PhoneNumber.Clean(phone),
                hash,
                role,
                status,
                mustChangePassword,
            },
            tx
        );
}
