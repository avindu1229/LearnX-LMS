using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Create an exam, or change its details while it is a draft.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class EditExamController(
    CourseAccess access, NpgsqlDataSource db, AssessmentStore assessmentStore, ExamAccess examAccess
) : ControllerBase
{
    /// <summary>Creates a draft exam.</summary>
    [HttpPost("courses/{courseId:int}/exams")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Create(int courseId, ExamInput input)
    {
        var me = User.GetUserId();
        if (!await access.IsCourseLecturerAsync(courseId, me))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO exams (course_id, title, description, instructions, exam_type, duration_minutes,
                allowed_attempts, shuffle_questions, shuffle_options, pass_percentage, created_by)
            VALUES (@courseId, @Title, @Description, @Instructions, @ExamType, @DurationMinutes,
                @AllowedAttempts, @ShuffleQuestions, @ShuffleOptions, @PassPercentage, @me)
            RETURNING id
            """,
            Params(input, new { courseId, me })
        );
        return StatusCode(201, await assessmentStore.ExamAsync(id));
    }

    /// <summary>Saves changes to an exam that is not scheduled yet.</summary>
    [HttpPut("exams/{id:int}")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Update(int id, ExamInput input)
    {
        if (await examAccess.OwnDraftAsync(this, id) is { } problem)
            return problem;
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE exams SET title = @Title, description = @Description, instructions = @Instructions,
                exam_type = @ExamType, duration_minutes = @DurationMinutes, allowed_attempts = @AllowedAttempts,
                shuffle_questions = @ShuffleQuestions, shuffle_options = @ShuffleOptions,
                pass_percentage = @PassPercentage, updated_at = now()
            WHERE id = @id
            """,
            Params(input, new { id })
        );
        return Ok(await assessmentStore.ExamAsync(id));
    }

    /// <summary>Puts the exam's values together for the SQL.</summary>
    private static DynamicParameters Params(ExamInput i, object extra)
    {
        var p = new DynamicParameters(extra);
        p.AddDynamicParams(
            new
            {
                Title = i.Title.Trim(),
                Description = TextInput.Clean(i.Description),
                Instructions = TextInput.Clean(i.Instructions),
                i.ExamType,
                i.DurationMinutes,
                i.AllowedAttempts,
                i.ShuffleQuestions,
                i.ShuffleOptions,
                i.PassPercentage,
            }
        );
        return p;
    }
}
