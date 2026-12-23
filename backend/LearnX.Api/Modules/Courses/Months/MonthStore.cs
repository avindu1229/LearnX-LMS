namespace LearnX.Api.Modules.Courses;

/// <summary>Reads the months of a class from the database.</summary>
public sealed class MonthStore(NpgsqlDataSource db)
{
    /// <summary>The first part of every month query. Without a student (@studentId is empty) every month is open.</summary>
    private const string MonthSelect = $"""
        SELECT cm.id, cm.package_id, cm.period, cm.title,
            (@studentId::int IS NULL
                OR can_open_month(@studentId, p.course_id, cm.package_id, cm.period)) AS is_open,
            ARRAY(SELECT t.name FROM course_topics t WHERE t.package_id = cm.package_id
                AND t.period = cm.period ORDER BY t.order_no, t.id)::text[] AS topic_names,
            n.tutes, n.papers, n.recordings, n.drafts, live.live_classes, live.next_live_at
        FROM class_months cm
        JOIN course_packages p ON p.id = cm.package_id
        CROSS JOIN LATERAL ({LessonCounts.Select}
            WHERE t.package_id = cm.package_id AND t.period = cm.period) n
        CROSS JOIN LATERAL (
            SELECT count(*)::int AS live_classes,
                min(l.starts_at) FILTER (WHERE {LiveClassStore.NotOver}) AS next_live_at
            FROM live_classes l WHERE l.package_id = cm.package_id AND l.period = cm.period) live
        """;

    /// <summary>All months of a class, the newest first.</summary>
    public async Task<IReadOnlyList<MonthDto>> MonthsAsync(int packageId, int? studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var sql = MonthSelect + " WHERE cm.package_id = @packageId ORDER BY cm.period DESC";
        return (await conn.QueryAsync<MonthDto>(sql, new { packageId, studentId })).AsList();
    }

    /// <summary>One month of a class, or null.</summary>
    public async Task<MonthDto?> MonthAsync(int packageId, string period, int? studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var sql = MonthSelect + " WHERE cm.package_id = @packageId AND cm.period = @period";
        return await conn.QuerySingleOrDefaultAsync<MonthDto>(sql, new { packageId, period, studentId });
    }

    /// <summary>One month by its number, or null.</summary>
    public async Task<MonthDto?> MonthAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        var sql = MonthSelect + " WHERE cm.id = @id";
        return await conn.QuerySingleOrDefaultAsync<MonthDto>(sql, new { id, studentId = (int?)null });
    }
}
