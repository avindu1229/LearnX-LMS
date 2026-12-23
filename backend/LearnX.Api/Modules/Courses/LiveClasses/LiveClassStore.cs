namespace LearnX.Api.Modules.Courses;

/// <summary>Reads live classes. Lists of the next classes leave out a class that is over.</summary>
public sealed class LiveClassStore(NpgsqlDataSource db)
{
    /// <summary>
    /// The first part of every query. Without a student (@studentId is empty) everything is open.
    /// The link is sent only to a student who can open the month, until the class is over.
    /// </summary>
    private const string LiveClassSelect = $"""
        SELECT l.id, l.course_id, c.title AS course_title, l.title, l.starts_at, l.minutes,
            l.package_id, p.name AS package_name, l.period, a.is_open,
            NOT ({NotOver}) AS is_over,
            CASE WHEN a.is_open AND (@studentId::int IS NULL OR {NotOver}) THEN l.join_link END AS join_link
        FROM live_classes l
        JOIN courses c ON c.id = l.course_id
        LEFT JOIN course_packages p ON p.id = l.package_id
        CROSS JOIN LATERAL (
            SELECT @studentId::int IS NULL
                OR can_open_month(@studentId, l.course_id, l.package_id, l.period) AS is_open) a
        """;

    /// <summary>True for a class that is not over yet.</summary>
    public const string NotOver = "l.starts_at + l.minutes * interval '1 minute' > now()";

    /// <summary>The next classes of one course.</summary>
    public async Task<IReadOnlyList<LiveClassDto>> OfCourseAsync(int courseId, int? studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var sql = $"{LiveClassSelect} WHERE l.course_id = @courseId AND {NotOver} ORDER BY l.starts_at, l.id";
        return (await conn.QueryAsync<LiveClassDto>(sql, new { courseId, studentId })).AsList();
    }

    /// <summary>The next classes that a student can join, in all published courses.</summary>
    public async Task<IReadOnlyList<LiveClassDto>> OfStudentAsync(int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var sql = $"""
            {LiveClassSelect}
            WHERE a.is_open AND c.status = 'PUBLISHED' AND {NotOver} ORDER BY l.starts_at, l.id LIMIT 5
            """;
        return (await conn.QueryAsync<LiveClassDto>(sql, new { studentId })).AsList();
    }

    /// <summary>Every class of one month, also the ones that are over. Without a package: those for every student.</summary>
    public async Task<IReadOnlyList<LiveClassDto>> OfMonthAsync(
        int courseId, int? packageId, string? period, int? studentId
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        var sql = $"""
            {LiveClassSelect}
            WHERE l.course_id = @courseId AND l.package_id IS NOT DISTINCT FROM @packageId::int
              AND l.period IS NOT DISTINCT FROM @period::text ORDER BY l.starts_at, l.id
            """;
        return (await conn.QueryAsync<LiveClassDto>(sql, new { courseId, packageId, period, studentId })).AsList();
    }

    /// <summary>One class, or null.</summary>
    public async Task<LiveClassDto?> OneAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<LiveClassDto>(
            LiveClassSelect + " WHERE l.id = @id",
            new { id, studentId = (int?)null }
        );
    }
}
