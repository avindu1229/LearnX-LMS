namespace LearnX.Api.Modules.Assessment;

/// <summary>All results of one exam, with average, highest and lowest.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class ExamResultsController(LecturerExamAccess lecturerExamAccess, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>All results of one exam.</summary>
    [HttpGet("exams/{examId:int}/results")]
    public async Task<IActionResult> Results(int examId)
    {
        var exam = await lecturerExamAccess.OwnExamAsync(examId, User);
        if (exam is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = (
            await conn.QueryAsync(
                """
                SELECT r.id, r.attempt_id, r.score, r.percentage, r.status, u.id AS student_id, u.full_name,
                    sp.student_number, (SELECT count(*)::int FROM attempt_answers aa WHERE aa.attempt_id = a.id
                    AND aa.marks_awarded IS NULL) AS pending_manual
                FROM results r JOIN exam_attempts a ON a.id = r.attempt_id JOIN users u ON u.id = a.student_id
                LEFT JOIN student_profiles sp ON sp.user_id = u.id
                WHERE a.exam_id = @examId ORDER BY r.percentage DESC
                """,
                new { examId }
            )
        ).ToList();
        var pcts = rows.Select(r => (decimal)r.percentage).ToList();
        return Ok(
            new
            {
                stats = new
                {
                    submitted = rows.Count,
                    average = pcts.Count > 0 ? Math.Round(pcts.Average(), 1) : 0,
                    highest = pcts.Count > 0 ? pcts.Max() : 0,
                    lowest = pcts.Count > 0 ? pcts.Min() : 0,
                    passRate = pcts.Count > 0 && exam.PassPercentage is { } pass
                        ? Math.Round(100m * pcts.Count(p => p >= pass) / pcts.Count, 1)
                        : (decimal?)null,
                },
                results = rows.Select(r => new
                {
                    resultId = (int)r.id,
                    attemptId = (int)r.attempt_id,
                    student = new
                    {
                        id = (int)r.student_id, fullName = (string)r.full_name,
                        studentNumber = (string?)r.student_number,
                    },
                    score = (decimal)r.score,
                    percentage = (decimal)r.percentage,
                    status = (string)r.status,
                    pendingManual = (int)r.pending_manual,
                }),
            }
        );
    }
}
