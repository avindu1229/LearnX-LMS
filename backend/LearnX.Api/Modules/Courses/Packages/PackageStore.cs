namespace LearnX.Api.Modules.Courses;

/// <summary>Reads packages (the classes of a lecturer) from the database.</summary>
public sealed class PackageStore(NpgsqlDataSource db)
{
    /// <summary>The first part of every package query. Without a student (@studentId is empty) every month is open.</summary>
    private const string PackageSelect = $"""
        SELECT p.id, p.course_id, p.kind, p.name,
            (SELECT count(*)::int FROM course_topics t WHERE t.package_id = p.id) AS topic_count,
            months.month_count, months.open_month_count, n.tutes, n.papers, n.recordings, n.drafts,
            (SELECT min(l.starts_at) FROM live_classes l
                WHERE l.package_id = p.id AND {LiveClassStore.NotOver}) AS next_live_at
        FROM course_packages p
        CROSS JOIN LATERAL ({LessonCounts.Select} WHERE t.package_id = p.id) n
        CROSS JOIN LATERAL (
            SELECT count(*)::int AS month_count,
                count(*) FILTER (WHERE @studentId::int IS NULL
                    OR can_open_month(@studentId, p.course_id, p.id, cm.period))::int AS open_month_count
            FROM class_months cm WHERE cm.package_id = p.id) months
        """;

    /// <summary>All packages of a course.</summary>
    public Task<IReadOnlyList<PackageDto>> PackagesAsync(int courseId, int? studentId = null) =>
        PackagesAsync([courseId], studentId);

    /// <summary>All packages of many courses.</summary>
    public async Task<IReadOnlyList<PackageDto>> PackagesAsync(int[] courseIds, int? studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var sql = PackageSelect + " WHERE p.course_id = ANY(@courseIds) ORDER BY p.id";
        return (await conn.QueryAsync<PackageDto>(sql, new { courseIds, studentId })).AsList();
    }

    /// <summary>One package, or null.</summary>
    public async Task<PackageDto?> PackageAsync(int id, int? studentId = null)
    {
        await using var conn = await db.OpenConnectionAsync();
        var sql = PackageSelect + " WHERE p.id = @id";
        return await conn.QuerySingleOrDefaultAsync<PackageDto>(sql, new { id, studentId });
    }
}
