namespace LearnX.Api.Modules.Courses;

/// <summary>Reads subjects from the database.</summary>
public sealed class SubjectStore(NpgsqlDataSource db)
{
    /// <summary>All subjects.</summary>
    public async Task<IReadOnlyList<SubjectDto>> SubjectsAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<SubjectDto>(
                """
                SELECT s.id, s.name, s.description,
                    (SELECT count(*)::int FROM courses c WHERE c.subject_id = s.id) AS course_count
                FROM subjects s ORDER BY s.name
                """
            )
        ).AsList();
    }

    /// <summary>One subject, or null.</summary>
    public async Task<SubjectDto?> SubjectAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<SubjectDto>(
            """
            SELECT s.id, s.name, s.description,
                (SELECT count(*)::int FROM courses c WHERE c.subject_id = s.id) AS course_count
            FROM subjects s WHERE s.id = @id
            """,
            new { id }
        );
    }
}
