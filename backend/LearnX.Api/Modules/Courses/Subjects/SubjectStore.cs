namespace LearnX.Api.Modules.Courses;

/// <summary>Reads subjects from the database.</summary>
public sealed class SubjectStore(NpgsqlDataSource db)
{
    /// <summary>The first part of both queries: the subject, and how many people teach and learn it.</summary>
    private const string SubjectSelect = """
        SELECT s.id, s.name, s.description,
            (SELECT count(*)::int FROM courses c WHERE c.subject_id = s.id) AS course_count,
            (SELECT count(DISTINCT c.lecturer_id)::int FROM courses c WHERE c.subject_id = s.id) AS lecturer_count,
            (SELECT count(DISTINCT e.student_id)::int FROM enrollments e JOIN courses c ON c.id = e.course_id
                WHERE c.subject_id = s.id AND e.status = 'ACTIVE') AS student_count
        FROM subjects s
        """;

    /// <summary>All subjects.</summary>
    public async Task<IReadOnlyList<SubjectDto>> SubjectsAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return (await conn.QueryAsync<SubjectDto>(SubjectSelect + " ORDER BY s.name")).AsList();
    }

    /// <summary>One subject, or null.</summary>
    public async Task<SubjectDto?> SubjectAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<SubjectDto>(SubjectSelect + " WHERE s.id = @id", new { id });
    }
}
