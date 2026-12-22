namespace LearnX.Api.Modules.Identity;

/// <summary>Creates lecturer accounts.</summary>
public sealed class LecturerCreator(NpgsqlDataSource db)
{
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
            var id = await UserInsert.InsertUserAsync(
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
                INSERT INTO lecturer_profiles (user_id, lecturer_number, department, qualification,
                    approval_status, reviewed_by, reviewed_at)
                VALUES (@id, @lecturerNumber, @department, @qualification, @approval, @approvedBy,
                    CASE WHEN @approvedBy IS NULL THEN NULL ELSE now() END)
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
}
