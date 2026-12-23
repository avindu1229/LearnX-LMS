using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Picks random approved questions by easy, medium and hard.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class SuggestQuestionsController(
    AssessmentStore assessmentStore, CourseAccess access, NpgsqlDataSource db
) : ControllerBase
{
    /// <summary>Random APPROVED questions split by difficulty (EASY/MEDIUM/HARD percentages). Nothing is saved.</summary>
    [HttpPost("exams/{id:int}/questions/suggest")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Suggest(int id, SuggestInput input)
    {
        var exam = await assessmentStore.ExamAsync(id);
        if (exam is null || !await access.IsCourseLecturerAsync(exam.CourseId, User.GetUserId()))
            return NotFound();
        var dist = input.Distribution ?? [];
        if (AssessmentRules.Levels.Sum(l => dist.GetValueOrDefault(l)) != 100 || dist.Values.Any(v => v < 0))
            return this.Error(400, "The EASY, MEDIUM and HARD percentages must add up to 100.");

        var wanted = AssessmentRules.CountPerLevel(input.Count, dist);
        await using var conn = await db.OpenConnectionAsync();
        var picked = new List<int>();
        var shortBy = new Dictionary<string, int>();
        foreach (var (level, count) in wanted)
        {
            var ids = await QuestionPicker.PickRandomAsync(conn, exam.CourseId, level, count, input);
            picked.AddRange(ids);
            shortBy[level] = count - ids.Count;
        }
        var questions = await QuestionPicker.LoadPickedAsync(conn, picked);
        return Ok(
            new
            {
                questions = picked
                    .Select(p => questions[p])
                    .Select(q => new
                    {
                        q.Id, q.TopicId, q.TopicName, type = q.QuestionType, q.Difficulty, q.Marks,
                        q.Language, text = q.QuestionText,
                    }),
                shortBy,
            }
        );
    }
}
