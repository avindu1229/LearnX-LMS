using System.Text.Json.Nodes;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Assessment;

/// <summary>The AI writes question drafts. Students never see them before the lecturer approves them.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class AiQuestionsController(
    CourseAccess access, QuestionGenerator questionGenerator, QuestionSaver questionSaver,
    QuestionStore questionStore
) : ControllerBase
{
    /// <summary>AI drafts questions from the topic's materials. All are DRAFT; invalid AI items are dropped and counted.</summary>
    [HttpPost("courses/{courseId:int}/questions/ai-generate")]
    [Authorize(Roles = Roles.Lecturer)]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> AiGenerate(int courseId, AiQuestionsInput input)
    {
        var me = User.GetUserId();
        if (!await access.IsCourseLecturerAsync(courseId, me))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(input.TopicId) != courseId)
            return this.Error(400, "Choose a topic of this course.");
        var answer = await questionGenerator.AskAiAsync(input, me, User.GetRole());

        var created = new List<int>();
        var rejected = 0;
        foreach (var item in AiJson.Parse(answer)?["questions"] as JsonArray ?? [])
        {
            var candidate = QuestionGenerator.FromAi(item, input);
            if (
                candidate is null
                || QuestionSaver.Validate(candidate) is not null
                || (input.Type is not null && candidate.Type != input.Type)
            )
            {
                rejected++;
                continue;
            }
            if (created.Count >= input.Count)
                break;
            created.Add(await questionSaver.InsertAsync(courseId, candidate, me, "AI"));
        }
        var dtos = new List<object>();
        foreach (var id in created)
            dtos.Add((await questionStore.DtoAsync(id))!);
        return StatusCode(201, new { questions = dtos, rejected });
    }
}
