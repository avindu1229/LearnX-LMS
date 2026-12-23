using LearnX.Api.Common.Ai;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// "Ask My Course": the AI answers only from the course materials and shows where the answer came from.
/// </summary>
public sealed class CourseAnswerService(CourseSearch courseSearch, IAiService ai)
{
    /// <summary>
    /// Ask My Course: search the materials first, then let the AI answer only from what was found.
    /// When nothing is found we say so honestly and give a short general hint.
    /// </summary>
    public async Task<(string Answer, List<SourceDto> Sources)> AnswerFromCourseAsync(
        int me, string role, int courseId, string lang, string history, NewMessageInput input
    )
    {
        // The AI only reads the months that this student can open.
        var studentId = role == Roles.Student ? me : (int?)null;
        var hits = await courseSearch.SearchAsync(courseId, input.Content, input.TopicId, studentId);
        if (hits.Count == 0)
        {
            var hintPrompt =
                $"{history}The student's question could not be found in the course materials. "
                + $"Say that briefly, then give one short general hint.\nQuestion: {input.Content}";
            var hint = await ai.RunAsync(
                me,
                role,
                new AiRequest(AiFeature.AskCourse, AiPrompts.Tutor(lang), hintPrompt, MaxOutputTokens: 400)
            );
            return ("I couldn't find this in the course materials.\n\n" + hint.Text, []);
        }

        var request = new AiRequest(
            AiFeature.AskCourse,
            AiPrompts.AskCourse(lang),
            $"{history}Question: {input.Content}",
            SearchHitText.Numbered(hits),
            MaxOutputTokens: 800
        );
        var result = await ai.RunAsync(me, role, request);
        return (result.Text, hits.Select(SearchHitText.ToSource).ToList());
    }
}
