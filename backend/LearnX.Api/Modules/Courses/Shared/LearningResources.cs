namespace LearnX.Api.Modules.Courses;

/// <summary>One thing a student can study for a topic. Kind: MATERIAL, FLASHCARD_SET, PRACTICE, AI_TUTOR, PAST_PAPER.</summary>
public sealed record LearningResource(string Kind, int Id, string Title, string Language, string Link);

/// <summary>
/// What M4 asks M2 for when it recommends "study this topic" (owner: M2):
///     var items = await resources.ForTopicAsync(topicId, "SI");
/// Published resources of the topic, best language first: the student's language, then BI, then the rest.
/// </summary>
public interface ILearningResources
{
    /// <summary>What a student can use to learn this topic.</summary>
    Task<IReadOnlyList<LearningResource>> ForTopicAsync(int topicId, string preferredLanguage, int max = 5);
}

/// <summary>Published materials and shared flashcards of the topic, then practice and the AI tutor as always-available steps.</summary>
public sealed class LearningResources(NpgsqlDataSource db) : ILearningResources
{
    public async Task<IReadOnlyList<LearningResource>> ForTopicAsync(int topicId, string preferredLanguage, int max = 5)
    {
        await using var conn = await db.OpenConnectionAsync();
        var items = (
            await conn.QueryAsync<LearningResource>(
                """
                SELECT kind, id, title, language, link FROM (
                    SELECT 'MATERIAL' AS kind, m.id, m.title, m.language,
                        '/courses/' || m.course_id || '?material=' || m.id AS link, 1 AS grp,
                        m.published_at AS at
                    FROM course_materials m WHERE m.topic_id = @topicId AND m.status = 'PUBLISHED'
                    UNION ALL
                    SELECT 'FLASHCARD_SET', f.id, f.title, f.language, '/flashcards?set=' || f.id, 2,
                        f.updated_at
                    FROM flashcard_sets f WHERE f.topic_id = @topicId AND f.visibility = 'SHARED'
                      AND f.status = 'PUBLISHED'
                ) x
                ORDER BY CASE WHEN language = @preferredLanguage THEN 0 WHEN language = 'BI' THEN 1 ELSE 2 END,
                    grp, at DESC NULLS LAST
                LIMIT @max
                """,
                new { topicId, preferredLanguage, max }
            )
        ).AsList();

        var topic = await conn.QuerySingleOrDefaultAsync<(int CourseId, string Name)>(
            "SELECT course_id, name FROM course_topics WHERE id = @topicId",
            new { topicId }
        );
        if (topic != default)
        {
            items.Add(
                new(
                    "PRACTICE", topicId, $"Practice questions: {topic.Name}", preferredLanguage,
                    $"/practice?course={topic.CourseId}&topic={topicId}"
                )
            );
            items.Add(
                new(
                    "AI_TUTOR", topicId, $"Ask the AI tutor about {topic.Name}", preferredLanguage,
                    $"/ai-tutor?course={topic.CourseId}&topic={topicId}"
                )
            );
        }
        return items;
    }
}
