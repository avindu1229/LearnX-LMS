using LearnX.Api.Common.Engagement;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Courses;

/// <summary>Send a question to the AI and get the answer (AI Tutor and Ask My Course).</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class ChatController(
    ConversationStore conversationStore, CourseAccess access, TopicAccess topicAccess, CourseAnswerService courseAnswerService,
    TutorAnswerService tutorAnswerService, IEngagementService engagement
) : ControllerBase
{
    /// <summary>Ask a question. COURSE mode answers only from the course's published materials and returns the sources.</summary>
    [HttpPost("ai/conversations/{id:int}/messages")]
    [Authorize(Roles = Roles.StudentOrLecturer)]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> Send(int id, NewMessageInput input)
    {
        var me = User.GetUserId();
        var role = User.GetRole();
        var conv = await conversationStore.LoadAsync(id, me);
        if (conv is null)
            return NotFound();
        // Access is checked again on every message: an enrolment may have ended since the chat started.
        if (conv.CourseId is int courseId && !await access.CanViewCourseAsync(courseId, me, role))
            return this.Error(403, "You no longer have access to this course.", ErrorCodes.NotEnrolled);
        if (
            input.TopicId is int topicId
            && (conv.CourseId is null || await access.GetCourseIdForTopicAsync(topicId) != conv.CourseId)
        )
            return this.Error(400, "Choose a topic of this course.");
        if (input.TopicId is int lesson && !await topicAccess.CanOpenAsync(lesson, me, role))
            return this.Error(403, "This month is not open for you yet.", ErrorCodes.NotEnrolled);

        var lang = input.Language ?? conv.Language;
        var history = await conversationStore.HistoryTextAsync(id);
        var (answer, sources) =
            conv.Mode == "COURSE"
                ? await courseAnswerService.AnswerFromCourseAsync(me, role, conv.CourseId!.Value, lang, history, input)
                : await tutorAnswerService.AnswerAsTutorAsync(me, role, conv.CourseId, lang, history, input.Content);
        var (userMsg, aiMsg) = await conversationStore.SaveMessagesAsync(id, input.Content.Trim(), answer, sources);

        if (role == Roles.Student)
            await engagement.RecordActivityAsync(
                me, LearningActivity.TutorQuestion, "AI_MESSAGE", userMsg.Id, conv.CourseId
            );
        return Ok(
            new { userMessage = ConversationStore.ToDto(userMsg), assistantMessage = ConversationStore.ToDto(aiMsg) }
        );
    }
}
