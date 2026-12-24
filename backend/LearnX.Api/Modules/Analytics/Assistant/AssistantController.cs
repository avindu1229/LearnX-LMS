using LearnX.Api.Common.Ai;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Analytics;

/// <summary>The AI study coach. It only gets numbers, topic names and dates, never a name or an id.</summary>
[ApiController]
[Route("api/me")]
[Authorize(Roles = Roles.Student)]
public sealed class AssistantController(StudentFacts studentFacts, StudentContext studentContext, IAiService ai)
    : ControllerBase
{
    /// <summary>AI explains the student's own numbers. The AI sees only numbers, topic names and dates: never names or ids.</summary>
    [HttpPost("assistant")]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> Assistant(AssistantInput input)
    {
        var me = User.GetUserId();
        var (facts, basedOn) = await studentFacts.CollectFactsAsync(me, input.CourseId);
        var lang = await studentContext.LanguageAsync(me);
        var system =
            "You are a friendly study coach for a Sri Lankan school student. Use only the facts given. Be encouraging and specific, "
            + "under 150 words, with 2-4 short bullet points of next steps. Never invent marks. "
            + AiPrompts.Language(lang);
        var result = await ai.RunAsync(
            me,
            User.GetRole(),
            new AiRequest(
                AiFeature.Assistant,
                system,
                $"Facts:\n{string.Join("\n", facts)}\n\nQuestion: {input.Question.Trim()}",
                MaxOutputTokens: 600
            )
        );
        return Ok(new { answer = result.Text, basedOn });
    }
}
