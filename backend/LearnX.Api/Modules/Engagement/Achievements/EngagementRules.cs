using LearnX.Api.Common.Engagement;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Rules for points, levels, streaks and short names. Change the XP numbers here.</summary>
public static class EngagementRules
{
    /// <summary>How much XP each activity gives.</summary>
    public static int Points(string activity) =>
        activity switch
        {
            LearningActivity.LessonCompleted => 5,
            LearningActivity.PracticeCompleted => 10,
            LearningActivity.FlashcardsReviewed => 5,
            LearningActivity.ExamSubmitted => 15,
            LearningActivity.StudyPlanItemDone => 10,
            LearningActivity.RecommendationDone => 5,
            _ => 0, // e.g. a tutor question counts for the streak only
        };

    /// <summary>The activity in words, for the points history.</summary>
    public static string Describe(string activity) =>
        activity switch
        {
            LearningActivity.LessonCompleted => "Finished a lesson",
            LearningActivity.PracticeCompleted => "Completed a practice set",
            LearningActivity.FlashcardsReviewed => "Reviewed flashcards",
            LearningActivity.TutorQuestion => "Asked the AI tutor",
            LearningActivity.ExamSubmitted => "Submitted an exam",
            LearningActivity.StudyPlanItemDone => "Finished a study plan task",
            LearningActivity.RecommendationDone => "Followed a recommendation",
            _ => "Learning activity",
        };

    /// <summary>Level = floor(xp / 100) + 1; progress inside the level.</summary>
    public static (int Level, int Current, int Target) Level(int xp) => (xp / 100 + 1, xp % 100, 100);

    /// <summary>Same day: unchanged. Next day: +1. Any gap: starts again at 1.</summary>
    public static (int Current, int Longest) NextStreak(int current, int longest, DateOnly? last, DateOnly today)
    {
        var next =
            last == today ? Math.Max(current, 1)
            : last == today.AddDays(-1) ? current + 1
            : 1;
        return (next, Math.Max(longest, next));
    }

    /// <summary>"Kasun Perera" → "Kasun P." (leaderboards never show full names, emails or marks).</summary>
    public static string DisplayName(string fullName)
    {
        var parts = fullName.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        return parts.Length switch
        {
            0 => "Student",
            1 => parts[0],
            _ => $"{parts[0]} {char.ToUpperInvariant(parts[^1][0])}.",
        };
    }

    /// <summary>"Nimal Perera" becomes "NP".</summary>
    public static string Initials(string fullName) =>
        string.Concat(
            fullName.Split(' ', StringSplitOptions.RemoveEmptyEntries).Take(2).Select(p => char.ToUpperInvariant(p[0]))
        );
}
