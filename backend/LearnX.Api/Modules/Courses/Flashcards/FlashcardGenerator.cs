using System.Text.Json.Nodes;
using LearnX.Api.Common.Ai;

namespace LearnX.Api.Modules.Courses;

/// <summary>Asks the AI to write flashcards from the topic or material text.</summary>
public sealed class FlashcardGenerator(NpgsqlDataSource db, MaterialTextReader materialTextReader, IAiService ai)
{
    /// <summary>True when the material belongs to this topic and students can already see it.</summary>
    public async Task<bool> IsPublishedMaterialAsync(int materialId, int topicId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS (SELECT 1 FROM course_materials
                           WHERE id = @materialId AND topic_id = @topicId AND status = 'PUBLISHED')
            """,
            new { materialId, topicId }
        );
    }

    /// <summary>The AI writes the cards from the material or topic text. Cards with an empty side are dropped.</summary>
    public async Task<CardInput[]> AskAiForCardsAsync(
        GenerateFlashcardsInput input, string? topicName, int me, string role
    )
    {
        var topicId = input.MaterialId is null ? input.TopicId : (int?)null;
        var (text, _) = await materialTextReader.TextForAsync(input.MaterialId, topicId, 8000);
        var request = new AiRequest(
            AiFeature.Flashcards,
            AiPrompts.Flashcards(input.Language),
            $"Make {input.Count} flashcards about \"{topicName}\".",
            text.Length > 0 ? text : null,
            JsonOutput: true,
            MaxOutputTokens: 2000
        );
        var result = await ai.RunAsync(me, role, request);
        var cards = (AiJson.Parse(result.Text)?["cards"] as JsonArray ?? [])
            .Select(c => (Front: AiJson.Str(c, "front", 300), Back: AiJson.Str(c, "back", 1000)))
            .Where(c => c.Front is not null && c.Back is not null)
            .Take(input.Count)
            .Select(c => new CardInput(null, c.Front!, c.Back!))
            .ToArray();
        if (cards.Length == 0)
            throw new AiUnavailableException("The AI did not return usable flashcards. Please try again.");
        return cards;
    }
}
