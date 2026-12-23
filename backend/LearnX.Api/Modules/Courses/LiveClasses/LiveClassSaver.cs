namespace LearnX.Api.Modules.Courses;

/// <summary>Saves and deletes live classes.</summary>
public sealed class LiveClassSaver(NpgsqlDataSource db)
{
    /// <summary>The month of the class, in Sri Lankan time. A class without a package has no month.</summary>
    private const string Month =
        "CASE WHEN @PackageId::int IS NULL THEN NULL ELSE to_char(@StartsAt AT TIME ZONE 'Asia/Colombo', 'YYYY-MM') END";

    /// <summary>Adds a class and returns its id.</summary>
    public Task<int> AddAsync(int courseId, LiveClassInput input) =>
        SaveAsync(
            $"""
            INSERT INTO live_classes (course_id, title, starts_at, minutes, join_link, package_id, period)
            VALUES (@courseId, @Title, @StartsAt, @Minutes, @JoinLink, @PackageId, {Month}) RETURNING id
            """,
            courseId,
            input
        );

    /// <summary>Changes a class and returns its id.</summary>
    public Task<int> UpdateAsync(int id, LiveClassInput input) =>
        SaveAsync(
            $"""
            UPDATE live_classes SET title = @Title, starts_at = @StartsAt, minutes = @Minutes,
                join_link = @JoinLink, package_id = @PackageId, period = {Month}
            WHERE id = @id RETURNING id
            """,
            id,
            input
        );

    /// <summary>Deletes a class, for example when it is cancelled.</summary>
    public async Task DeleteAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM live_classes WHERE id = @id", new { id });
    }

    /// <summary>Runs one of the two commands above. The number is the course for a new class, else the class.</summary>
    private async Task<int> SaveAsync(string sql, int number, LiveClassInput input)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int>(
            sql,
            new
            {
                courseId = number,
                id = number,
                Title = input.Title.Trim(),
                StartsAt = input.StartsAt.UtcDateTime,
                input.Minutes,
                JoinLink = input.JoinLink.Trim(),
                input.PackageId,
            }
        );
    }
}
