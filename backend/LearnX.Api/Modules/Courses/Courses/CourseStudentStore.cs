namespace LearnX.Api.Modules.Courses;

/// <summary>Reads the list of students in a course.</summary>
public sealed class CourseStudentStore(NpgsqlDataSource db)
{
    /// <summary>The students of a course.</summary>
    public async Task<PagedResult<CourseStudentDto>> StudentsAsync(int courseId, string? search, PageQuery paging)
    {
        const string where = """
            WHERE e.course_id = @courseId
              AND (@search::text IS NULL OR u.full_name ILIKE '%' || @search || '%'
                  OR sp.student_number ILIKE '%' || @search || '%')
            """;
        const string from =
            " FROM enrollments e JOIN users u ON u.id = e.student_id JOIN student_profiles sp ON sp.user_id = u.id ";
        var p = new
        {
            courseId,
            search = TextInput.Clean(search),
            paging.Limit,
            paging.Offset,
        };
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>("SELECT count(*)::int" + from + where, p);
        var rows = await conn.QueryAsync<CourseStudentDto>(
            "SELECT e.student_id, u.full_name, sp.student_number, e.status, e.source, e.enrolled_at, e.full_access,"
                + " (SELECT count(*)::int FROM month_access a JOIN course_packages cp ON cp.id = a.package_id"
                + " WHERE a.student_id = e.student_id AND cp.course_id = e.course_id) AS month_count"
                + from
                + where
                + " ORDER BY u.full_name LIMIT @Limit OFFSET @Offset",
            p
        );
        return paging.ToResult(rows.AsList(), total);
    }
}
