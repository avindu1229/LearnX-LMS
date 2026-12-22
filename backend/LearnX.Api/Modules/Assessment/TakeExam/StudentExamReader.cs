namespace LearnX.Api.Modules.Assessment;

/// <summary>Adds the student's own state to an exam: tries used, can start, result.</summary>
public static class StudentExamReader
{
    /// <summary>The exam as the student sees it: attempts used and if a result is ready.</summary>
    public static async Task<StudentExamDto> ToStudentAsync(NpgsqlConnection conn, ExamRow e, int me)
    {
        var s = await conn.QuerySingleAsync<(int Used, int? Active, int? ResultId)>(
            """
            SELECT (SELECT count(*)::int FROM exam_attempts WHERE exam_id = @Id AND student_id = @me),
                   (SELECT id FROM exam_attempts WHERE exam_id = @Id AND student_id = @me
                       AND status = 'IN_PROGRESS'),
                   (SELECT r.id FROM results r JOIN exam_attempts a ON a.id = r.attempt_id
                    WHERE a.exam_id = @Id AND a.student_id = @me AND r.status = 'RELEASED'
                    ORDER BY r.percentage DESC LIMIT 1)
            """,
            new { e.Id, me }
        );
        var canStart = e.Phase == "OPEN" && (s.Active is not null || s.Used < e.AllowedAttempts);
        return new StudentExamDto(
            e.Id,
            e.CourseId,
            e.CourseTitle,
            e.Title,
            e.ExamType,
            e.Instructions,
            e.DurationMinutes,
            e.AllowedAttempts,
            e.StartsAt,
            e.EndsAt,
            e.Status,
            e.Status == "CANCELLED" ? e.CancelReason : null,
            e.Phase,
            e.QuestionCount,
            e.TotalMarks,
            s.Used,
            s.Active,
            canStart,
            s.ResultId
        );
    }
}
