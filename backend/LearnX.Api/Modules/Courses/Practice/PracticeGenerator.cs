using LearnX.Api.Common.Ai;

namespace LearnX.Api.Modules.Courses;

/// <summary>Asks the AI to write practice questions about a topic.</summary>
public sealed class PracticeGenerator(MaterialTextReader materialTextReader, NpgsqlDataSource db, IAiService ai)
{
    /// <summary>The AI writes the questions from the topic's text. Questions with a wrong shape are dropped.</summary>
    public async Task<List<ValidQuestion>> AskAiForQuestionsAsync(PracticeInput input, int me, string role)
    {
        var (text, _) = await materialTextReader.TextForAsync(null, input.TopicId, 8000);
        await using var conn = await db.OpenConnectionAsync();
        var topicName = await conn.ExecuteScalarAsync<string>(
            "SELECT name FROM course_topics WHERE id = @TopicId",
            new { input.TopicId }
        );
        var difficulty = input.Difficulty.ToLowerInvariant();
        var type = input.QuestionType.Replace('_', ' ').ToLowerInvariant();
        var request = new AiRequest(
            AiFeature.Practice,
            AiPrompts.Practice(input.Language),
            $"Write {input.Count} {difficulty} {type} questions about \"{topicName}\".",
            text.Length > 0 ? text : null,
            JsonOutput: true,
            MaxOutputTokens: 2500
        );
        var result = await ai.RunAsync(me, role, request);
        var questions = PracticeRules.Validate(AiJson.Parse(result.Text), input.QuestionType, input.Count);
        if (questions.Count == 0)
            throw new AiUnavailableException("The AI did not return usable questions. Please try again.");
        return questions;
    }
}
