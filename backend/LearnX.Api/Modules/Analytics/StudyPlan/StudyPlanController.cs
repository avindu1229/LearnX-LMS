using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>The study plan: see it, make a new one and tick tasks.</summary>
[ApiController]
[Route("api/me")]
[Authorize(Roles = Roles.Student)]
public sealed class StudyPlanController(
    NpgsqlDataSource db, StudentContext studentContext, CourseAccess access,
    StudyPlanTopics studyPlanTopics
) : ControllerBase
{
    /// <summary>My current study plan.</summary>
    [HttpGet("study-plan")]
    public async Task<IActionResult> StudyPlan()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int?>(
            "SELECT id FROM study_plans WHERE student_id = @me AND status = 'ACTIVE'",
            new { me }
        );
        return Ok(new { plan = id is null ? null : await StudyPlanReader.LoadPlanAsync(conn, id.Value) });
    }

    /// <summary>Builds a new plan by rules (weak topics first, mock exam the day before the exam). The previous plan is archived.</summary>
    [HttpPost("study-plan")]
    public async Task<IActionResult> CreateStudyPlan(StudyPlanInput input)
    {
        var me = User.GetUserId();
        int? courseId = input.CourseId;
        DateOnly? examDate = null;
        string? examTitle = null;
        if (input.ExamId is { } examId)
        {
            var exam = (await studentContext.UpcomingExamsAsync(me)).FirstOrDefault(e => e.ExamId == examId);
            if (exam is null)
                return NotFound();
            courseId = exam.CourseId;
            examDate = DateOnly.FromDateTime(exam.StartsAt);
            examTitle = exam.Title;
        }
        if (courseId is null)
            return this.Error(400, "Choose a course or an exam.");
        if (!await access.IsEnrolledAsync(courseId.Value, me))
            return NotFound();

        await using var conn = await db.OpenConnectionAsync();
        var topics = await studyPlanTopics.TopicsToStudyAsync(conn, me, courseId.Value);
        if (topics.Count == 0)
            return this.Error(400, "This course has no topics yet.");
        var start = DateOnly.FromDateTime(DateTime.UtcNow);
        var items = StudyPlanRules.BuildPlan(topics, start, input.Days, input.MinutesPerDay, courseId.Value, examDate);
        var planId = await StudyPlanSaver.SavePlanAsync(
            conn,
            me,
            courseId.Value,
            input,
            start,
            StudyPlanTopics.SummaryFor(input, examTitle, topics),
            items
        );
        return StatusCode(201, await StudyPlanReader.LoadPlanAsync(conn, planId));
    }
}
