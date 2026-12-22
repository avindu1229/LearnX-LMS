namespace LearnX.Api.Common.Database;

/// <summary>Demo subjects, courses and topics, so a new database is not empty (development only).</summary>
public static class DemoCourses
{
    /// <summary>Two subjects, two published courses with topics, and the demo student enrolled in Science.</summary>
    public static async Task CreateAsync(NpgsqlConnection conn, int lecturerId, int studentId)
    {
        await conn.ExecuteAsync(
            """
            WITH sci AS (
                INSERT INTO subjects (name, description) VALUES ('Science', 'O/L Science') RETURNING id),
            maths AS (
                INSERT INTO subjects (name, description) VALUES ('Mathematics', 'O/L Mathematics') RETURNING id),
            c1 AS (
                INSERT INTO courses (subject_id, lecturer_id, course_code, title, description, semester,
                                     academic_year, price_lkr, status)
                SELECT id, @lecturerId, 'SCI-101', 'Grade 10 Science', 'Biology, chemistry and physics basics',
                       'Term 1', '2026/2027', 2500, 'PUBLISHED' FROM sci RETURNING id),
            c2 AS (
                INSERT INTO courses (subject_id, lecturer_id, course_code, title, description, semester,
                                     academic_year, price_lkr, status)
                SELECT id, @lecturerId, 'MAT-101', 'Grade 10 Mathematics', 'Algebra and geometry',
                       'Term 1', '2026/2027', 3000, 'PUBLISHED' FROM maths RETURNING id),
            t AS (
                INSERT INTO course_topics (course_id, name, order_no)
                SELECT c1.id, x.name, x.n
                FROM c1, (VALUES ('Photosynthesis', 1), ('Electricity', 2), ('Matter', 3)) AS x(name, n)
                UNION ALL
                SELECT c2.id, x.name, x.n
                FROM c2, (VALUES ('Algebra', 1), ('Geometry', 2)) AS x(name, n))
            INSERT INTO enrollments (student_id, course_id, status, source)
            SELECT @studentId, id, 'ACTIVE', 'SEED' FROM c1
            """,
            new { lecturerId, studentId }
        );
    }
}
