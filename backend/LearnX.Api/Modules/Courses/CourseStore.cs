using Dapper;
using LearnX.Api.Common.Web;
using Npgsql;

namespace LearnX.Api.Modules.Courses;

/// <summary>SQL for subjects, courses, topics and enrolments (owner: M2). Controllers check access before calling this.</summary>
public sealed class CourseStore(NpgsqlDataSource db)
{
    public const string CourseSelect = """
        SELECT c.id, c.course_code, c.title, c.description, c.subject_id, s.name AS subject_name,
               c.lecturer_id, u.full_name AS lecturer_name, c.semester, c.academic_year, c.status, c.price_lkr,
               c.created_at, c.updated_at,
               (SELECT count(*)::int FROM course_topics t WHERE t.course_id = c.id) AS topic_count,
               (SELECT count(*)::int FROM enrollments e WHERE e.course_id = c.id AND e.status = 'ACTIVE') AS student_count
        FROM courses c
        JOIN subjects s ON s.id = c.subject_id
        JOIN users u ON u.id = c.lecturer_id
        """;

    // ---------- Subjects ----------

    public async Task<IReadOnlyList<SubjectDto>> SubjectsAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<SubjectDto>(
                """
                SELECT s.id, s.name, s.description, (SELECT count(*)::int FROM courses c WHERE c.subject_id = s.id) AS course_count
                FROM subjects s ORDER BY s.name
                """
            )
        ).AsList();
    }

    public async Task<SubjectDto?> SubjectAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<SubjectDto>(
            """
            SELECT s.id, s.name, s.description, (SELECT count(*)::int FROM courses c WHERE c.subject_id = s.id) AS course_count
            FROM subjects s WHERE s.id = @id
            """,
            new { id }
        );
    }

    // ---------- Courses ----------

    public async Task<CourseRow?> CourseAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<CourseRow>(CourseSelect + " WHERE c.id = @id", new { id });
    }

    public async Task<IReadOnlyList<CourseRow>> MineAsync(int userId, bool lecturer)
    {
        var filter = lecturer
            ? "c.lecturer_id = @userId AND c.status <> 'ARCHIVED'"
            : "c.status = 'PUBLISHED' AND EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.student_id = @userId AND e.status = 'ACTIVE')";
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<CourseRow>(CourseSelect + $" WHERE {filter} ORDER BY c.title", new { userId })
        ).AsList();
    }

    public async Task<PagedResult<CourseSummary>> SearchAsync(
        string? search, string? status, int? subjectId, int? lecturerId, PageQuery paging
    )
    {
        const string where = """
            WHERE (@search::text IS NULL OR c.title ILIKE '%' || @search || '%' OR c.course_code ILIKE '%' || @search || '%')
              AND (@status::text IS NULL OR c.status = @status)
              AND (@subjectId::int IS NULL OR c.subject_id = @subjectId)
              AND (@lecturerId::int IS NULL OR c.lecturer_id = @lecturerId)
            """;
        var p = new
        {
            search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            status,
            subjectId,
            lecturerId,
            paging.Limit,
            paging.Offset,
        };
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>("SELECT count(*)::int FROM courses c " + where, p);
        var rows = await conn.QueryAsync<CourseRow>(
            CourseSelect + " " + where + " ORDER BY c.updated_at DESC LIMIT @Limit OFFSET @Offset",
            p
        );
        return paging.ToResult(rows.Select(r => r.ToSummary()).ToList(), total);
    }

    public async Task<string?> EnrollmentStatusAsync(int courseId, int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<string?>(
            "SELECT status FROM enrollments WHERE course_id = @courseId AND student_id = @studentId",
            new { courseId, studentId }
        );
    }

    // ---------- Topics ----------

    public async Task<IReadOnlyList<TopicDto>> TopicsAsync(int courseId, bool publishedMaterialsOnly)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<TopicDto>(
                """
                SELECT t.id, t.course_id, t.name, t.description, t.order_no,
                       (SELECT count(*)::int FROM course_materials m WHERE m.topic_id = t.id
                          AND (m.status = 'PUBLISHED' OR (NOT @publishedMaterialsOnly AND m.status = 'DRAFT'))) AS material_count
                FROM course_topics t WHERE t.course_id = @courseId ORDER BY t.order_no, t.id
                """,
                new { courseId, publishedMaterialsOnly }
            )
        ).AsList();
    }

    public async Task<TopicDto?> TopicAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<TopicDto>(
            """
            SELECT t.id, t.course_id, t.name, t.description, t.order_no,
                   (SELECT count(*)::int FROM course_materials m WHERE m.topic_id = t.id AND m.status <> 'ARCHIVED') AS material_count
            FROM course_topics t WHERE t.id = @id
            """,
            new { id }
        );
    }

    /// <summary>True if anything still points to the topic (materials, questions, flashcards, practice).</summary>
    public async Task<bool> TopicInUseAsync(int topicId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var questions = await conn.ExecuteScalarAsync<bool>(
            """
            SELECT to_regclass('questions') IS NOT NULL
            """
        );
        var sql = """
            SELECT EXISTS (SELECT 1 FROM course_materials WHERE topic_id = @topicId)
                OR EXISTS (SELECT 1 FROM flashcard_sets WHERE topic_id = @topicId)
                OR EXISTS (SELECT 1 FROM practice_sets WHERE topic_id = @topicId)
            """;
        if (questions)
            sql += " OR EXISTS (SELECT 1 FROM questions WHERE topic_id = @topicId)";
        return await conn.ExecuteScalarAsync<bool>(sql, new { topicId });
    }

    // ---------- Students in a course ----------

    public async Task<PagedResult<CourseStudentDto>> StudentsAsync(int courseId, string? search, PageQuery paging)
    {
        const string where = """
            WHERE e.course_id = @courseId
              AND (@search::text IS NULL OR u.full_name ILIKE '%' || @search || '%' OR sp.student_number ILIKE '%' || @search || '%')
            """;
        const string from =
            " FROM enrollments e JOIN users u ON u.id = e.student_id JOIN student_profiles sp ON sp.user_id = u.id ";
        var p = new
        {
            courseId,
            search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            paging.Limit,
            paging.Offset,
        };
        await using var conn = await db.OpenConnectionAsync();
        var total = await conn.ExecuteScalarAsync<int>("SELECT count(*)::int" + from + where, p);
        var rows = await conn.QueryAsync<CourseStudentDto>(
            "SELECT e.student_id, u.full_name, sp.student_number, e.status, e.source, e.enrolled_at"
                + from
                + where
                + " ORDER BY u.full_name LIMIT @Limit OFFSET @Offset",
            p
        );
        return paging.ToResult(rows.AsList(), total);
    }
}
