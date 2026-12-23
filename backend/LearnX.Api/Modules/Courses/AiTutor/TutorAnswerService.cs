using LearnX.Api.Common.Ai;

namespace LearnX.Api.Modules.Courses;

/// <summary>"AI Tutor": the AI answers like a friendly teacher, without reading the materials.</summary>
public sealed class TutorAnswerService(IAiService ai, NpgsqlDataSource db)
{
    /// <summary>AI tutor: a general teacher. It has no sources because it does not read the materials.</summary>
    public async Task<(string Answer, List<SourceDto> Sources)> AnswerAsTutorAsync(
        int me, string role, int? courseId, string lang, string history, string question
    )
    {
        var context = courseId is int id ? await CourseContextAsync(id) : "";
        var request = new AiRequest(
            AiFeature.Tutor,
            AiPrompts.Tutor(lang),
            $"{context}{history}Question: {question}",
            MaxOutputTokens: 800
        );
        var result = await ai.RunAsync(me, role, request);
        return (result.Text, []);
    }

    /// <summary>Tutor mode only gets the course title and topic names, never other people's data.</summary>
    private async Task<string> CourseContextAsync(int courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var info = await conn.QuerySingleAsync<(string Title, string? Topics)>(
            """
            SELECT c.title, string_agg(t.name, ', ' ORDER BY t.order_no)
            FROM courses c LEFT JOIN course_topics t ON t.course_id = c.id
            WHERE c.id = @courseId GROUP BY c.title
            """,
            new { courseId }
        );
        return $"The student is studying the course \"{info.Title}\" (topics: {info.Topics}).\n";
    }
}
