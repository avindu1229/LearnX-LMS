using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>The student's exam list.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Student)]
public sealed class StudentExamsController(NpgsqlDataSource db, AssessmentStore assessmentStore, CourseAccess access)
    : ControllerBase
{
    /// <summary>All exams of my courses.</summary>
    [HttpGet("me/exams")]
    public async Task<IActionResult> MyExams([FromQuery] string? phase, [FromQuery] int? courseId)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var exams = await conn.QueryAsync<ExamRow>(
            AssessmentStore.ExamSelect
                + """
                 WHERE e.status IN ('SCHEDULED', 'CANCELLED')
                   AND (@courseId::int IS NULL OR e.course_id = @courseId)
                   AND EXISTS (SELECT 1 FROM enrollments en WHERE en.course_id = e.course_id
                       AND en.student_id = @me AND en.status = 'ACTIVE')
                 ORDER BY e.starts_at
                """,
            new { me, courseId }
        );
        var list = new List<StudentExamDto>();
        foreach (var e in exams)
        {
            if (phase is not null && e.Phase != phase)
                continue;
            list.Add(await StudentExamReader.ToStudentAsync(conn, e, me));
        }
        return Ok(list);
    }

    /// <summary>One exam, before I start it.</summary>
    [HttpGet("me/exams/{examId:int}")]
    public async Task<IActionResult> MyExam(int examId)
    {
        var me = User.GetUserId();
        var exam = await assessmentStore.ExamAsync(examId);
        if (
            exam is null
            || exam.Status is not ("SCHEDULED" or "CANCELLED")
            || !await access.IsEnrolledAsync(exam.CourseId, me)
        )
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        return Ok(await StudentExamReader.ToStudentAsync(conn, exam, me));
    }
}
