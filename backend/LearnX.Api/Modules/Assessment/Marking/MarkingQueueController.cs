namespace LearnX.Api.Modules.Assessment;

/// <summary>What a lecturer still has to mark, and the attempts of one exam.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class MarkingQueueController(NpgsqlDataSource db, LecturerExamAccess lecturerExamAccess) : ControllerBase
{
    /// <summary>Exams of this lecturer with work to do: answers to mark and results waiting to be verified or released.</summary>
    [HttpGet("lecturer/marking-queue")]
    public async Task<IActionResult> Queue()
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync(
            """
            SELECT e.id, e.title, c.title AS course_title,
                   count(DISTINCT a.id) FILTER (WHERE EXISTS (SELECT 1 FROM attempt_answers aa
                       WHERE aa.attempt_id = a.id AND aa.marks_awarded IS NULL))::int AS to_mark,
                   count(DISTINCT r.id) FILTER (WHERE r.status IN ('DRAFT', 'VERIFIED'))::int AS unreleased,
                   count(DISTINCT a.id) FILTER (WHERE a.status <> 'IN_PROGRESS')::int AS submitted
            FROM exams e JOIN courses c ON c.id = e.course_id
            JOIN exam_attempts a ON a.exam_id = e.id LEFT JOIN results r ON r.attempt_id = a.id
            WHERE c.lecturer_id = @me AND a.status <> 'IN_PROGRESS'
            GROUP BY e.id, e.title, c.title
            HAVING count(DISTINCT r.id) FILTER (WHERE r.status IN ('DRAFT', 'VERIFIED')) > 0
            ORDER BY to_mark DESC, e.id DESC LIMIT 10
            """,
            new { me = User.GetUserId() }
        );
        return Ok(
            rows.Select(r => new
            {
                examId = (int)r.id, title = (string)r.title, courseTitle = (string)r.course_title,
                toMark = (int)r.to_mark, unreleased = (int)r.unreleased, submitted = (int)r.submitted,
            })
        );
    }

    /// <summary>All attempts of one exam.</summary>
    [HttpGet("exams/{examId:int}/attempts")]
    public async Task<IActionResult> Attempts(int examId, [FromQuery] string? status)
    {
        if (await lecturerExamAccess.OwnExamAsync(examId, User) is null)
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync(
            """
            SELECT a.id, a.status, a.started_at, a.submitted_at, u.id AS student_id, u.full_name,
                sp.student_number, COALESCE((SELECT sum(aa.auto_marks) FROM attempt_answers aa
                WHERE aa.attempt_id = a.id), 0) AS auto_score,
                (SELECT count(*)::int FROM attempt_answers aa WHERE aa.attempt_id = a.id
                AND aa.marks_awarded IS NULL) AS pending_manual, r.id AS result_id, r.status AS result_status,
                r.score
            FROM exam_attempts a JOIN users u ON u.id = a.student_id
            LEFT JOIN student_profiles sp ON sp.user_id = u.id
            LEFT JOIN results r ON r.attempt_id = a.id
            WHERE a.exam_id = @examId AND (@status::text IS NULL OR a.status = @status)
            ORDER BY a.submitted_at NULLS LAST, a.id
            """,
            new { examId, status = string.IsNullOrWhiteSpace(status) ? null : status }
        );
        var integrity = await IntegrityReader.IntegrityAsync(conn, examId);
        return Ok(
            rows.Select(r => new
            {
                attemptId = (int)r.id,
                student = new
                {
                    id = (int)r.student_id, fullName = (string)r.full_name,
                    studentNumber = (string?)r.student_number,
                },
                status = (string)r.status,
                startedAt = (DateTime)r.started_at,
                submittedAt = (DateTime?)r.submitted_at,
                autoScore = (decimal)r.auto_score,
                pendingManual = r.status == "IN_PROGRESS" ? 0 : (int)r.pending_manual,
                resultId = (int?)r.result_id,
                resultStatus = (string?)r.result_status,
                score = (decimal?)r.score,
                integrityLevel = integrity.TryGetValue((int)r.id, out var i) ? i.Level : "NORMAL",
            })
        );
    }
}
