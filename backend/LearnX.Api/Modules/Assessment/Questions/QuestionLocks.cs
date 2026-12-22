namespace LearnX.Api.Modules.Assessment;

/// <summary>A question that is used in an exam cannot be changed freely.</summary>
public static class QuestionLocks
{
    public static async Task<bool> InScheduledExamAsync(NpgsqlConnection conn, int id) =>
        await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM exam_questions eq JOIN exams e ON e.id = eq.exam_id WHERE eq.question_id = @id AND e.status = 'SCHEDULED')",
            new { id }
        );

    public static async Task<bool> LockedAsync(NpgsqlConnection conn, int id) =>
        await InScheduledExamAsync(conn, id)
        || await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM attempt_answers WHERE question_id = @id)",
            new { id }
        );
}
