using System.Text.Json;
using LearnX.Api.Common.Web;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Reads exams and attempts from the database.</summary>
public sealed class AssessmentStore(NpgsqlDataSource db)
{
    /// <summary>One authorized lecturer/admin course scope, reused by all overview queries.</summary>
    private const string OverviewScopeSql = """
        WITH scoped AS (
            SELECT e.*, c.title AS course_title, c.lecturer_id
            FROM exams e
            JOIN courses c ON c.id = e.course_id
            WHERE (@admin OR c.lecturer_id = @me)
              AND (@courseId::int IS NULL OR e.course_id = @courseId)
        )
        """;

    /// <summary>Filters that apply to the requested page and its total, but not to summary cards.</summary>
    private const string OverviewFilterSql = """
        WHERE (@search::text IS NULL OR e.title ILIKE '%' || @search || '%')
          AND (@status::text IS NULL OR e.status = @status)
          AND (
              @category = 'ALL'
              OR (@category = 'SCHEDULED' AND e.status = 'SCHEDULED' AND e.starts_at > now())
              OR (@category = 'IN_PROGRESS' AND e.status = 'SCHEDULED'
                  AND e.starts_at <= now() AND e.ends_at > now())
              OR (@category = 'COMPLETED' AND e.status = 'SCHEDULED' AND e.ends_at <= now())
              OR (@category = 'DRAFTS' AND e.status = 'DRAFT')
          )
        """;

    /// <summary>The first part of every exam query.</summary>
    public const string ExamSelect = """
        SELECT e.id, e.course_id, c.title AS course_title, c.lecturer_id, e.title, e.description,
            e.instructions, e.exam_type, e.duration_minutes, e.allowed_attempts, e.shuffle_questions,
            e.shuffle_options, e.allow_handwritten_upload, e.pass_percentage, e.starts_at, e.ends_at, e.status,
            e.cancel_reason, e.created_at, (SELECT count(*)::int FROM exam_questions eq
            WHERE eq.exam_id = e.id) AS question_count,
            COALESCE((SELECT sum(eq.marks) FROM exam_questions eq WHERE eq.exam_id = e.id), 0) AS total_marks,
            COALESCE((SELECT array_agg(DISTINCT q.topic_id) FROM exam_questions eq
            JOIN questions q ON q.id = eq.question_id
                         WHERE eq.exam_id = e.id), '{}')::integer[] AS topic_ids
        FROM exams e JOIN courses c ON c.id = e.course_id
        """;

    /// <summary>The first part of every attempt query.</summary>
    private const string AttemptSelect = """
        SELECT id, exam_id, student_id, attempt_no, started_at, expires_at, submitted_at, status,
               question_order::text AS question_order, option_order::text AS option_order
        FROM exam_attempts
        """;

    /// <summary>One exam, or null.</summary>
    public async Task<ExamRow?> ExamAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<ExamRow>(ExamSelect + " WHERE e.id = @id", new { id });
    }

    /// <summary>
    /// Reads the overview page and summary from independent aggregates. Attempts, answers, results and
    /// enrolments are never joined as raw rows, so one-to-many relationships cannot inflate counts.
    /// </summary>
    public async Task<ExamOverviewData> ExamOverviewAsync(
        bool admin, int me, int? courseId, string? search, string? status, string category, PageQuery paging
    )
    {
        var parameters = new
        {
            admin,
            me,
            courseId,
            search,
            status,
            category,
            paging.Limit,
            paging.Offset,
        };

        // Each statement uses its own course scope. Rollups return one row per exam/course before joining.
        var sql = $"""
            {OverviewScopeSql}
            SELECT count(*) FILTER (WHERE status = 'SCHEDULED' AND starts_at > now())::int AS scheduled,
                   count(*) FILTER (WHERE status = 'SCHEDULED' AND ends_at <= now())::int AS completed,
                   count(*) FILTER (WHERE status = 'DRAFT')::int AS drafts,
                   count(*) FILTER (
                       WHERE status = 'SCHEDULED' AND ends_at <= now()
                         AND EXISTS (
                             SELECT 1 FROM exam_attempts a
                             JOIN results r ON r.attempt_id = a.id
                             WHERE a.exam_id = scoped.id AND r.status IN ('DRAFT', 'VERIFIED')
                         )
                   )::int AS completed_awaiting_review,
                   (SELECT next_exam.title FROM scoped next_exam
                    WHERE next_exam.status = 'SCHEDULED' AND next_exam.starts_at > now()
                    ORDER BY next_exam.starts_at, next_exam.id LIMIT 1) AS next_scheduled_title,
                   (SELECT next_exam.starts_at FROM scoped next_exam
                    WHERE next_exam.status = 'SCHEDULED' AND next_exam.starts_at > now()
                    ORDER BY next_exam.starts_at, next_exam.id LIMIT 1) AS next_scheduled_at
            FROM scoped;

            {OverviewScopeSql}
            SELECT count(*)::int FROM scoped e
            {OverviewFilterSql};

            WITH scoped AS (
                SELECT e.*, c.title AS course_title, c.lecturer_id
                FROM exams e
                JOIN courses c ON c.id = e.course_id
                WHERE (@admin OR c.lecturer_id = @me)
                  AND (@courseId::int IS NULL OR e.course_id = @courseId)
            ), attempt_counts AS (
                SELECT a.exam_id,
                       count(DISTINCT a.student_id) FILTER (
                           WHERE a.status IN ('SUBMITTED', 'AUTO_SUBMITTED')
                       )::int AS submitted_student_count,
                       count(DISTINCT a.id) FILTER (
                           WHERE a.status IN ('SUBMITTED', 'AUTO_SUBMITTED')
                             AND EXISTS (
                                 SELECT 1 FROM attempt_answers aa
                                 WHERE aa.attempt_id = a.id AND aa.marks_awarded IS NULL
                             )
                       )::int AS pending_marking_attempt_count
                FROM exam_attempts a
                WHERE a.exam_id IN (SELECT id FROM scoped)
                GROUP BY a.exam_id
            ), result_counts AS (
                SELECT a.exam_id,
                       count(*) FILTER (WHERE r.status IN ('DRAFT', 'VERIFIED'))::int AS unreleased_result_count,
                       count(*) FILTER (WHERE r.status = 'RELEASED')::int AS released_result_count
                FROM results r
                JOIN exam_attempts a ON a.id = r.attempt_id
                WHERE a.exam_id IN (SELECT id FROM scoped)
                GROUP BY a.exam_id
            ), eligible_counts AS (
                SELECT en.course_id, count(*)::int AS eligible_student_count
                FROM enrollments en
                WHERE en.status = 'ACTIVE'
                  AND en.course_id IN (SELECT DISTINCT course_id FROM scoped)
                GROUP BY en.course_id
            )
            SELECT e.id, e.course_id, e.course_title, e.lecturer_id, e.title, e.description,
                   e.instructions, e.exam_type, e.duration_minutes, e.allowed_attempts,
                   e.shuffle_questions, e.shuffle_options, e.allow_handwritten_upload,
                   e.pass_percentage, e.starts_at, e.ends_at, e.status, e.cancel_reason, e.created_at,
                   (SELECT count(*)::int FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count,
                   COALESCE((SELECT sum(eq.marks) FROM exam_questions eq WHERE eq.exam_id = e.id), 0) AS total_marks,
                   COALESCE((SELECT array_agg(DISTINCT q.topic_id) FROM exam_questions eq
                             JOIN questions q ON q.id = eq.question_id WHERE eq.exam_id = e.id), ARRAY[]::integer[]) AS topic_ids,
                   COALESCE(ac.submitted_student_count, 0) AS submitted_student_count,
                   COALESCE(ec.eligible_student_count, 0) AS eligible_student_count,
                   COALESCE(ac.pending_marking_attempt_count, 0) AS pending_marking_attempt_count,
                   COALESCE(rc.unreleased_result_count, 0) AS unreleased_result_count,
                   COALESCE(rc.released_result_count, 0) AS released_result_count
            FROM scoped e
            LEFT JOIN attempt_counts ac ON ac.exam_id = e.id
            LEFT JOIN result_counts rc ON rc.exam_id = e.id
            LEFT JOIN eligible_counts ec ON ec.course_id = e.course_id
            {OverviewFilterSql}
            ORDER BY COALESCE(e.starts_at, e.created_at) DESC, e.id DESC
            LIMIT @Limit OFFSET @Offset;
            """;

        await using var conn = await db.OpenConnectionAsync();
        using var grids = await conn.QueryMultipleAsync(sql, parameters);
        var summary = await grids.ReadSingleAsync<ExamOverviewSummary>();
        var total = await grids.ReadSingleAsync<int>();
        var items = (await grids.ReadAsync<ExamRow>()).AsList();
        return new ExamOverviewData(items, total, summary);
    }

    /// <summary>One attempt, or null.</summary>
    public async Task<AttemptRow?> AttemptAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<AttemptRow>(AttemptSelect + " WHERE id = @id", new { id });
    }

    /// <summary>The attempt that the student is writing now, or null.</summary>
    public async Task<AttemptRow?> OpenAttemptAsync(int examId, int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<AttemptRow>(
            AttemptSelect + " WHERE exam_id = @examId AND student_id = @studentId AND status = 'IN_PROGRESS'",
            new { examId, studentId }
        );
    }

    /// <summary>The order in which this student sees the questions.</summary>
    public static List<int> QuestionOrder(AttemptRow a) => JsonSerializer.Deserialize<List<int>>(a.QuestionOrder) ?? [];

    /// <summary>The order in which this student sees the answer options.</summary>
    public static Dictionary<int, List<int>> OptionOrder(AttemptRow a) =>
        (JsonSerializer.Deserialize<Dictionary<string, List<int>>>(a.OptionOrder) ?? []).ToDictionary(
            kv => int.Parse(kv.Key),
            kv => kv.Value
        );
}
