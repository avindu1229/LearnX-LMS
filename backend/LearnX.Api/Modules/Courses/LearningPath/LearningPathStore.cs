namespace LearnX.Api.Modules.Courses;

/// <summary>Reads how far a student is: in one course (the path) and in all courses (the cards).</summary>
public sealed class LearningPathStore(NpgsqlDataSource db)
{
    /// <summary>One row for each topic of the course, in order.</summary>
    public async Task<IEnumerable<PathStopRow>> StopsAsync(int courseId, int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<PathStopRow>(
            """
            SELECT t.id AS topic_id,
                (SELECT count(*)::int FROM course_materials m
                    WHERE m.topic_id = t.id AND m.status = 'PUBLISHED') AS material_count,
                (SELECT count(*)::int FROM course_materials m
                    JOIN material_progress p ON p.material_id = m.id AND p.student_id = @studentId
                    WHERE m.topic_id = t.id AND m.status = 'PUBLISHED'
                      AND p.completed_at IS NOT NULL) AS done_count,
                (SELECT count(*)::int FROM practice_sets s WHERE s.topic_id = t.id
                    AND s.student_id = @studentId AND s.checked_at IS NOT NULL) AS practice_count,
                (SELECT max(round(100 * s.score / NULLIF(s.total, 0)))::int FROM practice_sets s
                    WHERE s.topic_id = t.id AND s.student_id = @studentId
                      AND s.checked_at IS NOT NULL) AS best_practice,
                (SELECT count(*)::int FROM flashcard_sets f WHERE f.topic_id = t.id
                    AND ((f.visibility = 'SHARED' AND f.status = 'PUBLISHED')
                      OR (f.owner_id = @studentId AND f.status <> 'ARCHIVED'))) AS flashcard_sets
            FROM course_topics t WHERE t.course_id = @courseId ORDER BY t.order_no, t.id
            """,
            new { courseId, studentId }
        );
    }

    /// <summary>For each of my courses: how many open materials it has, and how many I finished.</summary>
    public async Task<IEnumerable<CourseProgress>> ProgressAsync(int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<CourseProgress>(
            """
            SELECT e.course_id, count(m.id)::int AS material_count, count(p.completed_at)::int AS done_count
            FROM enrollments e
            LEFT JOIN course_materials m ON m.course_id = e.course_id AND m.status = 'PUBLISHED'
                AND can_open_topic(e.student_id, m.topic_id)
            LEFT JOIN material_progress p ON p.material_id = m.id AND p.student_id = e.student_id
            WHERE e.student_id = @studentId AND e.status = 'ACTIVE'
            GROUP BY e.course_id
            """,
            new { studentId }
        );
    }
}
