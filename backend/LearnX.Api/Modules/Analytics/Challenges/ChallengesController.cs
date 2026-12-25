using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Challenges between students of one class: see them, answer one, and send one.</summary>
[ApiController]
[Route("api/me")]
[Authorize(Roles = Roles.Student)]
public sealed class ChallengesController(ChallengeStore challenges, QuestionBankReader bank, TopicAccess access)
    : ControllerBase
{
    /// <summary>The challenges from classmates, for one topic or for all topics.</summary>
    [HttpGet("challenges")]
    public async Task<IActionResult> List([FromQuery] int? topicId) =>
        Ok(await challenges.ForStudentAsync(User.GetUserId(), topicId));

    /// <summary>One challenge with its paper, without the right answers.</summary>
    [HttpGet("challenges/{id:int}")]
    public async Task<IActionResult> Paper(int id)
    {
        var challenge = (await challenges.ForStudentAsync(User.GetUserId(), id: id)).FirstOrDefault();
        if (challenge is null)
            return NotFound();
        var questions = TopicPaperRules.ForStudent(await bank.OfChallengeAsync(id));
        return Ok(new { challenge, questions });
    }

    /// <summary>Marks the paper and saves the best score. Every question needs an answer.</summary>
    [HttpPost("challenges/{id:int}/check")]
    public async Task<IActionResult> Check(int id, PaperAnswersInput input)
    {
        var me = User.GetUserId();
        if ((await challenges.ForStudentAsync(me, id: id)).Count == 0)
            return NotFound();
        var questions = await bank.OfChallengeAsync(id);
        if (questions.Count == 0 || !TopicPaperRules.AllAnswered(questions, input.Answers))
            return this.Error(400, "Answer every question first.");
        var result = TopicPaperRules.Mark(questions, input.Answers);
        await challenges.SaveResultAsync(id, me, result);
        return Ok(result);
    }

    /// <summary>Sends a challenge about this topic to the class.</summary>
    [HttpPost("topics/{topicId:int}/challenges")]
    public async Task<IActionResult> Send(int topicId)
    {
        var me = User.GetUserId();
        if (!await access.CanOpenAsync(topicId, me, User.GetRole()))
            return NotFound();
        var id = await challenges.CreateAsync(me, topicId);
        return id is null
            ? this.Error(409, "You already sent a challenge about this topic today. Try again tomorrow.")
            : StatusCode(201, new { id });
    }
}
