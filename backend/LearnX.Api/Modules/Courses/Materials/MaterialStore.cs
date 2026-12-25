namespace LearnX.Api.Modules.Courses;

/// <summary>Reads one material from the database, and remembers when a student opened it.</summary>
public sealed class MaterialStore(NpgsqlDataSource db)
{
    /// <summary>The first part of every material query.</summary>
    public const string MaterialSelect = $"""
        SELECT m.id, m.course_id, m.topic_id, t.name AS topic_name, m.title, m.description, m.kind, m.language,
            m.status, m.text_status, m.file_id, f.original_name AS file_name, f.size_bytes AS file_size,
            f.content_type, m.url, m.note_text, m.uploaded_by AS uploaded_by_id,
            {LessonCounts.TypeOf} AS lesson_type, m.lesson_date, u.full_name AS uploaded_by_name, m.uploaded_at, m.updated_at, m.published_at,
            CASE WHEN @studentId::int IS NULL THEN NULL
                    ELSE EXISTS (SELECT 1 FROM material_progress p WHERE p.material_id = m.id
                        AND p.student_id = @studentId AND p.completed_at IS NOT NULL)
               END AS is_completed
        FROM course_materials m
        JOIN course_topics t ON t.id = m.topic_id
        JOIN users u ON u.id = m.uploaded_by
        LEFT JOIN stored_files f ON f.id = m.file_id
        """;

    /// <summary>One material, or null.</summary>
    public async Task<MaterialRow?> LoadAsync(int id, int? studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<MaterialRow>(
            MaterialSelect + " WHERE m.id = @id",
            new { id, studentId }
        );
    }

    /// <summary>The materials of one month of a class, by date. Without a class: those for every student.</summary>
    public async Task<IReadOnlyList<MaterialRow>> OfMonthAsync(
        int courseId, int? packageId, string? period, int? studentId
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<MaterialRow>(
            MaterialSelect
                + """
                 WHERE m.course_id = @courseId AND t.package_id IS NOT DISTINCT FROM @packageId::int
                  AND t.period IS NOT DISTINCT FROM @period::text
                  AND (m.status = 'PUBLISHED' OR (@studentId::int IS NULL AND m.status = 'DRAFT'))
                ORDER BY m.lesson_date, m.id
                """,
            new { courseId, packageId, period, studentId }
        );
        return rows.AsList();
    }

    /// <summary>Sets the "last changed" time.</summary>
    public async Task TouchAsync(int studentId, int materialId)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            INSERT INTO material_progress (student_id, material_id) VALUES (@studentId, @materialId)
            ON CONFLICT (student_id, material_id) DO UPDATE SET last_opened_at = now()
            """,
            new { studentId, materialId }
        );
    }
}
