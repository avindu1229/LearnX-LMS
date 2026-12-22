namespace LearnX.Api.Modules.Identity;

/// <summary>Creates student and admin accounts.</summary>
public sealed class AccountCreator(NpgsqlDataSource db)
{
    /// <summary>
    /// Creates USER + STUDENT_PROFILE in one transaction. The database picks the student number (e.g. 001A).
    /// Returns null if the email was taken.
    /// </summary>
    public async Task<(int Id, string StudentNumber)?> CreateStudentAsync(RegisterStudentRequest r)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        try
        {
            var id = await UserInsert.InsertUserAsync(
                conn,
                tx,
                r.FullName,
                r.Email,
                PasswordHasher.Hash(r.Password),
                Roles.Student,
                AccountStatus.Active,
                false
            );
            var number = await conn.ExecuteScalarAsync<string>(
                """
                INSERT INTO student_profiles (user_id, student_number, institution, preferred_language)
                VALUES (@id, next_student_number(), @Institution, @Lang) RETURNING student_number
                """,
                new
                {
                    id,
                    Institution = TextInput.Clean(r.Institution),
                    Lang = r.PreferredLanguage ?? "EN",
                },
                tx
            );
            await tx.CommitAsync();
            return (id, number!);
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return null;
        }
    }

    /// <summary>Creates the first admin. Does nothing if the email already exists.</summary>
    public async Task<int?> CreateAdminIfMissingAsync(string fullName, string email, string password)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int?>(
            """
            INSERT INTO users (full_name, email, password_hash, role, status)
            VALUES (@fullName, @email, @hash, 'admin', 'ACTIVE')
            ON CONFLICT ((lower(email))) DO NOTHING
            RETURNING id
            """,
            new
            {
                fullName,
                email,
                hash = PasswordHasher.Hash(password),
            }
        );
    }
}
