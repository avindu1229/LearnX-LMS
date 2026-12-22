using System.Text.Json;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Reads exams and attempts from the database.</summary>
public sealed class AssessmentStore(NpgsqlDataSource db)
{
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
