namespace LearnX.Api.Modules.Courses;

/// <summary>Reads courses from the database. Controllers check who may see them before calling this.</summary>
public sealed class CourseStore(NpgsqlDataSource db)
{
    /// <summary>The first part of every course query, so all of them read the same columns.</summary>
    public const string CourseSelect = """
        SELECT c.id, c.course_code, c.title, c.description, c.subject_id, s.name AS subject_name,
               c.lecturer_id, u.full_name AS lecturer_name, c.grade, c.semester, c.academic_year, c.status,
               c.price_lkr, c.hidden_reason,
               c.created_at, c.updated_at,
               (SELECT count(*)::int FROM course_topics t WHERE t.course_id = c.id) AS topic_count,
               (SELECT count(*)::int FROM enrollments e WHERE e.course_id = c.id
                   AND e.status = 'ACTIVE') AS student_count
        FROM courses c
        JOIN subjects s ON s.id = c.subject_id
        JOIN users u ON u.id = c.lecturer_id
        """;

    /// <summary>One course, or null.</summary>
    public async Task<CourseRow?> CourseAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<CourseRow>(CourseSelect + " WHERE c.id = @id", new { id });
    }

    /// <summary>A student's enrolled courses, or a lecturer's own courses.</summary>
    public async Task<IReadOnlyList<CourseRow>> MineAsync(int userId, bool lecturer)
    {
        var filter = lecturer
            ? "c.lecturer_id = @userId AND (c.status <> 'ARCHIVED' OR c.hidden_reason IS NOT NULL)"
            : "c.status = 'PUBLISHED' AND EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.student_id = @userId AND e.status = 'ACTIVE')";
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<CourseRow>(CourseSelect + $" WHERE {filter} ORDER BY c.title", new { userId })
        ).AsList();
    }

    /// <summary>The courses that a lecturer archived. A course hidden by an admin is not one of them.</summary>
    public async Task<IEnumerable<CourseRow>> ArchivedAsync(int lecturerId)
    {
        const string where = "WHERE c.lecturer_id = @lecturerId AND c.status = 'ARCHIVED' AND c.hidden_reason IS NULL";
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<CourseRow>($"{CourseSelect} {where} ORDER BY c.title", new { lecturerId });
    }

    /// <summary>One page of courses that match the admin's search.</summary>
    public async Task<PagedResult<CourseSummary>> SearchAsync(
        string? search, string? status, int? subjectId, int? lecturerId, PageQuery paging
    )
    {
        const string where = """
            WHERE (@search::text IS NULL OR c.title ILIKE '%' || @search || '%'
                OR c.course_code ILIKE '%' || @search || '%')
              AND (@status::text IS NULL OR c.status = @status)
              AND (@subjectId::int IS NULL OR c.subject_id = @subjectId)
              AND (@lecturerId::int IS NULL OR c.lecturer_id = @lecturerId)
            """;
        var p = new
        {
            search = TextInput.Clean(search),
            status,
            subjectId,
            lecturerId,
            paging.Limit,
            paging.Offset,
        };
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>("SELECT count(*)::int FROM courses c " + where, p);
        var rows = await conn.QueryAsync<CourseRow>(
            CourseSelect + " " + where + " ORDER BY c.updated_at DESC LIMIT @Limit OFFSET @Offset",
            p
        );
        return paging.ToResult(rows.Select(r => r.ToSummary()).ToList(), total);
    }

    /// <summary>If the student is enrolled: ACTIVE, CANCELLED or null.</summary>
    public async Task<string?> EnrollmentStatusAsync(int courseId, int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<string?>(
            "SELECT status FROM enrollments WHERE course_id = @courseId AND student_id = @studentId",
            new { courseId, studentId }
        );
    }
}
