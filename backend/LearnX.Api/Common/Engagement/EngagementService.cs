namespace LearnX.Api.Common.Engagement;

/// <summary>Learning activities that earn XP / count for the streak (API_CONTRACT.md §5.4). M5 decides the points.</summary>
public static class LearningActivity
{
    public const string LessonCompleted = "LESSON_COMPLETED";       // +5 XP   (M2: material marked complete)
    public const string PracticeCompleted = "PRACTICE_COMPLETED";   // +10 XP  (M2: practice set checked)
    public const string FlashcardsReviewed = "FLASHCARDS_REVIEWED"; // +5 XP   (M2: ≥10 cards reviewed in a set, once a day)
    public const string TutorQuestion = "TUTOR_QUESTION";           // 0 XP, counts for the streak (M2)
    public const string ExamSubmitted = "EXAM_SUBMITTED";           // +15 XP  (M3)
    public const string StudyPlanItemDone = "STUDY_PLAN_ITEM_DONE"; // +10 XP  (M4)
    public const string RecommendationDone = "RECOMMENDATION_DONE"; // +5 XP   (M4)
}

/// <summary>
/// Tell M5 a student did something useful (owner: M5). Example (M2, material completed):
///     await engagement.RecordActivityAsync(me, LearningActivity.LessonCompleted, "MATERIAL", materialId, courseId);
/// Idempotent: the same (studentId, activity, sourceType, sourceId) counts only once.
/// </summary>
public interface IEngagementService
{
    Task RecordActivityAsync(int studentId, string activity, string sourceType, int sourceId, int? courseId = null);
}

/// <summary>
/// STUB added by the team lead in Phase 1: does nothing, so M2/M3/M4 can already call it.
/// M5 replaces it with the real service (XP, streaks, badges) and changes the line in Program.cs.
/// </summary>
public sealed class NoOpEngagementService : IEngagementService
{
    public Task RecordActivityAsync(int studentId, string activity, string sourceType, int sourceId, int? courseId = null) => Task.CompletedTask;
}
