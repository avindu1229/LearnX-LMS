namespace LearnX.Api.Modules.Identity;

/// <summary>Creates lecturer accounts.</summary>
public sealed class LecturerCreator(NpgsqlDataSource db)
{
    /// <summary>
    /// Creates the user and the lecturer profile. The database picks the lecturer ID (e.g. LEC-0001).
    /// Returns null if the email was taken.
    /// </summary>
    public async Task<int?> CreateLecturerAsync(NewLecturer lecturer)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        try
        {
            var id = await UserInsert.InsertUserAsync(
                conn, tx, lecturer.FullName, lecturer.Email, lecturer.Phone,
                PasswordHasher.Hash(lecturer.Password), Roles.Lecturer, lecturer.Status, lecturer.MustChangePassword
            );
            await InsertProfileAsync(conn, tx, id, lecturer);
            await tx.CommitAsync();
            return id;
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return null;
        }
    }

    /// <summary>Saves the teaching details.</summary>
    private static Task InsertProfileAsync(NpgsqlConnection conn, NpgsqlTransaction tx, int id, NewLecturer lecturer) =>
        conn.ExecuteAsync(
            """
            INSERT INTO lecturer_profiles (user_id, lecturer_number, department, workplace, qualification_level,
                qualification, years_experience, about_teaching, profile_link,
                approval_status, reviewed_by, reviewed_at)
            VALUES (@id, next_lecturer_number(), @Department, @Workplace, @QualificationLevel,
                @Qualification, @YearsExperience, @AboutTeaching, @ProfileLink,
                @approval, @ApprovedBy, CASE WHEN @ApprovedBy IS NULL THEN NULL ELSE now() END)
            """,
            new
            {
                id,
                Department = lecturer.Department.Trim(),
                Workplace = TextInput.Clean(lecturer.Workplace),
                lecturer.QualificationLevel,
                Qualification = TextInput.Clean(lecturer.Qualification),
                lecturer.YearsExperience,
                AboutTeaching = TextInput.Clean(lecturer.AboutTeaching),
                ProfileLink = TextInput.Clean(lecturer.ProfileLink),
                lecturer.ApprovedBy,
                approval = lecturer.ApprovedBy is null ? ApprovalStatus.Pending : ApprovalStatus.Approved,
            },
            tx
        );
}
