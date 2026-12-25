namespace LearnX.Api.Modules.Courses;

/// <summary>Reads the lecturers that an admin can choose for a course.</summary>
public sealed class LecturerOptionsStore(NpgsqlDataSource db)
{
    /// <summary>Approved lecturers with an active account (names only).</summary>
    public async Task<IReadOnlyList<PersonRef>> ActiveAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<PersonRef>(
                """
                SELECT u.id, u.full_name FROM users u JOIN lecturer_profiles lp ON lp.user_id = u.id
                WHERE u.role = 'lecturer' AND u.status = 'ACTIVE' AND lp.approval_status = 'APPROVED'
                ORDER BY u.full_name
                """
            )
        ).AsList();
    }
}
