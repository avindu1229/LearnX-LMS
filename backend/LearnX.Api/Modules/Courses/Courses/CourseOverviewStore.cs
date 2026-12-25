namespace LearnX.Api.Modules.Courses;

/// <summary>Reads the numbers for the admin's courses page.</summary>
public sealed class CourseOverviewStore(NpgsqlDataSource db)
{
    /// <summary>Counts the courses by status, and the students who learn in at least one course.</summary>
    public async Task<CourseTotals> TotalsAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleAsync<CourseTotals>(
            """
            SELECT count(*) FILTER (WHERE status = 'PUBLISHED')::int AS published,
                   count(*) FILTER (WHERE status = 'DRAFT')::int AS draft,
                   count(*) FILTER (WHERE hidden_reason IS NOT NULL)::int AS hidden,
                   (SELECT count(DISTINCT student_id)::int FROM enrollments WHERE status = 'ACTIVE') AS learners
            FROM courses
            """
        );
    }

    /// <summary>Published courses with an empty topic or without students. The worst ones come first.</summary>
    public async Task<IReadOnlyList<CourseToCheck>> NeedsLookAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<CourseToCheck>(
                """
                SELECT * FROM (
                    SELECT c.id AS course_id, c.title, u.full_name AS lecturer_name,
                        (SELECT count(*)::int FROM course_topics t WHERE t.course_id = c.id
                            AND NOT EXISTS (SELECT 1 FROM course_materials m
                                WHERE m.topic_id = t.id AND m.status = 'PUBLISHED')) AS empty_topics,
                        (SELECT count(*)::int FROM enrollments e WHERE e.course_id = c.id
                            AND e.status = 'ACTIVE') AS student_count
                    FROM courses c JOIN users u ON u.id = c.lecturer_id
                    WHERE c.status = 'PUBLISHED') AS course
                WHERE empty_topics > 0 OR student_count = 0
                ORDER BY empty_topics DESC, title LIMIT 5
                """
            )
        ).AsList();
    }
}
