namespace LearnX.Api.Common.Engagement;

/// <summary>Learning activities that earn XP / count for the streak (API_CONTRACT.md §5.4). M5 decides the points.</summary>
public static class LearningActivity
{
    public const string LessonCompleted = "LESSON_COMPLETED"; // +5 XP   (M2: material marked complete)
    public const string PracticeCompleted = "PRACTICE_COMPLETED"; // +10 XP  (M2: practice set checked)
    public const string FlashcardsReviewed = "FLASHCARDS_REVIEWED"; // +5 XP   (M2: ≥10 cards reviewed in a set, once a day)
    public const string TutorQuestion = "TUTOR_QUESTION"; // 0 XP, counts for the streak (M2)
    public const string ExamSubmitted = "EXAM_SUBMITTED"; // +15 XP  (M3)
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
    /// <summary>Saves that a student did something useful, and gives the XP for it.</summary>
    Task RecordActivityAsync(int studentId, string activity, string sourceType, int sourceId, int? courseId = null);
}
