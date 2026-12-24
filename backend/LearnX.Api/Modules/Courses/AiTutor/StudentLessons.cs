namespace LearnX.Api.Modules.Courses;

/// <summary>Tells the AI tutor which lessons a student has, in a few plain lines. No names of people.</summary>
public sealed class StudentLessons(NpgsqlDataSource db)
{
    /// <summary>
    /// One line for each course: its open topics, and the topics of months that the student does not have.
    /// Without a course, all published courses of the student. At most ten courses, to keep the question short.
    /// </summary>
    public async Task<string> DescribeAsync(int studentId, int? courseId)
    {
        const string sql = """
            SELECT c.title,
                string_agg(t.name, ', ' ORDER BY t.order_no) FILTER (WHERE can_open_topic(@studentId, t.id)) AS open,
                string_agg(t.name, ', ' ORDER BY t.order_no) FILTER (WHERE NOT can_open_topic(@studentId, t.id)) AS closed
            FROM enrollments e
            JOIN courses c ON c.id = e.course_id AND c.status = 'PUBLISHED'
            LEFT JOIN course_topics t ON t.course_id = c.id
            WHERE e.student_id = @studentId AND e.status = 'ACTIVE' AND (@courseId::int IS NULL OR c.id = @courseId)
            GROUP BY c.id, c.title ORDER BY c.title LIMIT 10
            """;
        await using var conn = await db.OpenConnectionAsync();
        var courses = await conn.QueryAsync<(string Title, string? Open, string? Closed)>(sql, new { studentId, courseId });
        return string.Concat(courses.Select(c => Line(c.Title, c.Open, c.Closed)));
    }

    /// <summary>The line of one course.</summary>
    public static string Line(string title, string? open, string? closed)
    {
        var line = $"The student has the course \"{title}\". Open lessons: {open ?? "none yet"}.";
        if (closed is not null)
            line += $" Lessons of months the student does not have: {closed}.";
        return line + "\n";
    }
}
