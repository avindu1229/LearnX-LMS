namespace LearnX.Api.Modules.Identity;

/// <summary>Creates student, lecturer and admin accounts.</summary>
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
            var id = await InsertUserAsync(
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
                "INSERT INTO student_profiles (user_id, student_number, institution, preferred_language) VALUES (@id, next_student_number(), @Institution, @Lang) RETURNING student_number",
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

    /// <summary>Creates USER + LECTURER_PROFILE. Returns null if a unique value was taken.</summary>
    public async Task<int?> CreateLecturerAsync(
        string fullName, string email, string password, string lecturerNumber, string department,
        string? qualification, string status, bool mustChangePassword, int? approvedBy
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        try
        {
            var id = await InsertUserAsync(
                conn,
                tx,
                fullName,
                email,
                PasswordHasher.Hash(password),
                Roles.Lecturer,
                status,
                mustChangePassword
            );
            await conn.ExecuteAsync(
                """
                INSERT INTO lecturer_profiles (user_id, lecturer_number, department, qualification, approval_status, reviewed_by, reviewed_at)
                VALUES (@id, @lecturerNumber, @department, @qualification, @approval, @approvedBy, CASE WHEN @approvedBy IS NULL THEN NULL ELSE now() END)
                """,
                new
                {
                    id,
                    lecturerNumber,
                    department,
                    qualification = TextInput.Clean(qualification),
                    approvedBy,
                    approval = approvedBy is null ? "PENDING" : "APPROVED",
                },
                tx
            );
            await tx.CommitAsync();
            return id;
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return null;
        }
    }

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

    private static Task<int> InsertUserAsync(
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
