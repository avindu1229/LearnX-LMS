using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>A student answers the question bank of one topic.</summary>
[ApiController]
[Route("api/me/topics/{topicId:int}/questions")]
[Authorize(Roles = Roles.Student)]
public sealed class QuestionBankController(QuestionBankReader bank, TopicAccess access, StudentMarks marks)
    : ControllerBase
{
    /// <summary>The questions, without the right answers.</summary>
    [HttpGet]
    public async Task<IActionResult> Questions(int topicId)
    {
        if (!await access.CanOpenAsync(topicId, User.GetUserId(), User.GetRole()))
            return NotFound();
        var (topicName, courseTitle) = await bank.TopicAsync(topicId);
        var questions = TopicPaperRules.ForStudent(await bank.OfTopicAsync(topicId));
        return Ok(new { topicId, topicName, courseTitle, questions });
    }

    /// <summary>Marks the answers and saves the score. Every question needs an answer.</summary>
    [HttpPost("check")]
    public async Task<IActionResult> Check(int topicId, PaperAnswersInput input)
    {
        if (!await access.CanOpenAsync(topicId, User.GetUserId(), User.GetRole()))
            return NotFound();
        var questions = await bank.OfTopicAsync(topicId);
        if (questions.Count == 0 || !TopicPaperRules.AllAnswered(questions, input.Answers))
            return this.Error(400, "Answer every question first.");
        var result = TopicPaperRules.Mark(questions, input.Answers);
        await marks.SaveBankResultAsync(User.GetUserId(), topicId, result);
        return Ok(result);
    }
}
