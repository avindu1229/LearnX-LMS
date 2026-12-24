using System.Text.Json;
using LearnX.Api.Common.Ai;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Courses;

/// <summary>AI summary of one material or one topic. A summary is made once and then reused.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class SummaryController(
    TopicAccess topicAccess, SummaryStore summaryStore, MaterialTextReader materialTextReader, IAiService ai
) : ControllerBase
{
    /// <summary>AI summary of one material or a whole topic. Cached per material/topic + length + language.</summary>
    [HttpPost("ai/summary")]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> Summary(SummaryInput input)
    {
        var me = User.GetUserId();
        if ((input.MaterialId is null) == (input.TopicId is null))
            return this.Error(400, "Choose a material or a topic.");
        if (
            await summaryStore.TopicInCourseAsync(input) is not int topicId
            || !await topicAccess.CanOpenAsync(topicId, me, User.GetRole())
        )
            return NotFound();

        if (await summaryStore.FindSavedAsync(input) is { } saved)
        {
            var savedSources = JsonSerializer.Deserialize<List<SourceDto>>(saved.Sources, WebJson.Options);
            return Ok(new { summary = saved.Summary, sources = savedSources, cached = true });
        }

        var (text, sections) = await materialTextReader.TextForAsync(input.MaterialId, input.TopicId);
        if (text.Length == 0)
            return this.Error(409, "There is no readable text to summarise yet.", ErrorCodes.InvalidState);
        var result = await ai.RunAsync(
            me,
            User.GetRole(),
            new AiRequest(
                AiFeature.Summary,
                AiPrompts.Summary(input.Length, input.Language),
                "Summarise this for revision.",
                text,
                MaxOutputTokens: input.Length == "DETAILED" ? 1500 : 700
            )
        );
        var sources = sections.Take(5).Select(SearchHitText.ToSource).ToList();
        await summaryStore.SaveSummaryAsync(input, result.Text, sources);
        return Ok(new { summary = result.Text, sources, cached = false });
    }
}
