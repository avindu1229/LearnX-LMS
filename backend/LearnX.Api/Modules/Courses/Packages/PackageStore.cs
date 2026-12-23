namespace LearnX.Api.Modules.Courses;

/// <summary>Reads packages from the database.</summary>
public sealed class PackageStore(NpgsqlDataSource db)
{
    /// <summary>The first part of every package query.</summary>
    private const string PackageSelect = """
        SELECT p.id, p.course_id, p.kind, p.name,
            (SELECT count(*)::int FROM course_topics t WHERE t.package_id = p.id) AS topic_count
        FROM course_packages p
        """;

    /// <summary>All packages of a course.</summary>
    public async Task<IReadOnlyList<PackageDto>> PackagesAsync(int courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<PackageDto>(
                PackageSelect + " WHERE p.course_id = @courseId ORDER BY p.id",
                new { courseId }
            )
        ).AsList();
    }

    /// <summary>One package, or null.</summary>
    public async Task<PackageDto?> PackageAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<PackageDto>(PackageSelect + " WHERE p.id = @id", new { id });
    }
}
