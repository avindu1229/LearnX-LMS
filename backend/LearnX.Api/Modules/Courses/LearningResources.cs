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
    Task<IReadOnlyList<LearningResource>> ForTopicAsync(int topicId, string preferredLanguage, int max = 5);
}

/// <summary>
/// STUB (Phase 1): returns an empty list so M4 can already call it.
/// The real version (materials, shared flashcards, practice, AI tutor, past papers) comes in M2 build step 8.
/// </summary>
public sealed class LearningResources : ILearningResources
{
    public Task<IReadOnlyList<LearningResource>> ForTopicAsync(int topicId, string preferredLanguage, int max = 5) =>
        Task.FromResult<IReadOnlyList<LearningResource>>([]);
}
