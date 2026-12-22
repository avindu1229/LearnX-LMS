namespace LearnX.Api.Modules.Identity;

/// <summary>Finds users and changes their profile.</summary>
public sealed class UserStore(NpgsqlDataSource db)
{
    /// <summary>The first part of every profile query.</summary>
    public const string ProfileSelect = """
        SELECT u.id, u.full_name, u.email, u.role, u.status, u.created_at, u.is_super_admin,
               sp.student_number, sp.institution, sp.preferred_language,
               lp.lecturer_number, lp.department, lp.qualification, lp.approval_status, lp.review_reason
        FROM users u
        LEFT JOIN student_profiles sp ON sp.user_id = u.id
        LEFT JOIN lecturer_profiles lp ON lp.user_id = u.id
        """;

    /// <summary>Finds a user by email, or null.</summary>
    public async Task<UserRow?> FindByEmailAsync(string email)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<UserRow>(
            "SELECT * FROM users WHERE lower(email) = lower(@email)",
            new { email }
        );
    }

    /// <summary>Finds a user by id, or null.</summary>
    public async Task<UserRow?> FindByIdAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<UserRow>("SELECT * FROM users WHERE id = @id", new { id });
    }

    /// <summary>The user with the student or lecturer details.</summary>
    public async Task<ProfileRow?> GetProfileAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<ProfileRow>(ProfileSelect + " WHERE u.id = @id", new { id });
    }

    /// <summary>True when an account already uses this email.</summary>
    public async Task<bool> EmailExistsAsync(string email)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM users WHERE lower(email) = lower(@email))",
            new { email }
        );
    }

    /// <summary>True when a lecturer already has this number.</summary>
    public async Task<bool> LecturerNumberExistsAsync(string number)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM lecturer_profiles WHERE lower(lecturer_number) = lower(@number))",
            new { number }
        );
    }

    /// <summary>Saves the changes from the profile page.</summary>
    public async Task UpdateProfileAsync(int id, string role, UpdateProfileRequest r)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            "UPDATE users SET full_name = @name, updated_at = now() WHERE id = @id",
            new { id, name = r.FullName.Trim() },
            tx
        );
        if (role == Roles.Student)
            await conn.ExecuteAsync(
                """
                UPDATE student_profiles SET institution = @inst,
                    preferred_language = COALESCE(@lang, preferred_language) WHERE user_id = @id
                """,
                new
                {
                    id,
                    inst = TextInput.Clean(r.Institution),
                    lang = r.PreferredLanguage,
                },
                tx
            );
        if (role == Roles.Lecturer && !string.IsNullOrWhiteSpace(r.Department))
            await conn.ExecuteAsync(
                "UPDATE lecturer_profiles SET department = @dept, qualification = @qual WHERE user_id = @id",
                new
                {
                    id,
                    dept = r.Department.Trim(),
                    qual = TextInput.Clean(r.Qualification),
                },
                tx
            );
        await tx.CommitAsync();
    }
}
