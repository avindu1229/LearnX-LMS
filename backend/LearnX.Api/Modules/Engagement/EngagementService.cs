using Dapper;
using LearnX.Api.Common.Engagement;
using LearnX.Api.Common.Events;
using LearnX.Api.Common.Notifications;
using Npgsql;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Pure Module 5 rules (no database), unit-tested in LearnX.Tests.</summary>
public static class EngagementRules
{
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

    public static string Initials(string fullName) =>
        string.Concat(
            fullName.Split(' ', StringSplitOptions.RemoveEmptyEntries).Take(2).Select(p => char.ToUpperInvariant(p[0]))
        );
}

/// <summary>
/// Module 5: the real engagement service (replaces the Phase 1 no-op). Gives XP once per (activity, source),
/// keeps the learning-day streak (Sri Lanka date) and awards badges, with an ACHIEVEMENT notification.
/// </summary>
public sealed class EngagementService(
    NpgsqlDataSource db, INotificationService notifications, ILogger<EngagementService> logger
) : IEngagementService
{
    private const string Today = "(now() AT TIME ZONE 'Asia/Colombo')::date";

    public async Task RecordActivityAsync(
        int studentId, string activity, string sourceType, int sourceId, int? courseId = null
    )
    {
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            var isStudent = await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS (SELECT 1 FROM users WHERE id = @studentId AND role = 'student')",
                new { studentId }
            );
            if (!isStudent)
                return;
            var added = await conn.ExecuteScalarAsync<long?>(
                """
                INSERT INTO point_transactions (student_id, activity, source_type, source_id, course_id, points, description)
                VALUES (@studentId, @activity, @sourceType, @sourceId, @courseId, @points, @description)
                ON CONFLICT (student_id, activity, source_type, source_id) DO NOTHING RETURNING id
                """,
                new
                {
                    studentId,
                    activity,
                    sourceType,
                    sourceId,
                    courseId,
                    points = EngagementRules.Points(activity),
                    description = EngagementRules.Describe(activity),
                }
            );
            if (added is null)
                return; // already counted

            await UpdateStreakAsync(conn, studentId);
            await CheckBadgesAsync(conn, studentId);
        }
        catch (Exception ex)
        {
            // Engagement must never break the action that triggered it (submitting an exam, finishing a lesson...).
            logger.LogWarning(ex, "Engagement update failed for {Activity}", activity);
        }
    }

    /// <summary>Awards every badge whose rule the student now meets (each badge once).</summary>
    public async Task CheckBadgesAsync(NpgsqlConnection conn, int studentId)
    {
        var met = (
            await conn.QueryAsync<string>(
                """
                SELECT b.code FROM badges b
                WHERE NOT EXISTS (SELECT 1 FROM student_badges sb WHERE sb.badge_id = b.id AND sb.student_id = @studentId)
                  AND CASE b.criteria_type
                    WHEN 'ACTIVITY_COUNT' THEN (SELECT count(*) FROM point_transactions WHERE student_id = @studentId) >= b.criteria_value
                    WHEN 'STREAK_DAYS' THEN COALESCE((SELECT longest_streak FROM streaks WHERE student_id = @studentId), 0) >= b.criteria_value
                    WHEN 'ACTIVE_COURSES' THEN (SELECT count(*) FROM enrollments WHERE student_id = @studentId AND status = 'ACTIVE') >= b.criteria_value
                    WHEN 'FLASHCARD_DAYS' THEN (SELECT count(DISTINCT source_id) FROM point_transactions WHERE student_id = @studentId AND activity = 'FLASHCARDS_REVIEWED') >= b.criteria_value
                    WHEN 'RESULTS_AT_LEAST_80' THEN (SELECT count(*) FROM v_exam_results WHERE student_id = @studentId AND percentage >= 80) >= b.criteria_value
                    WHEN 'RESULT_IMPROVED_BY' THEN EXISTS (
                        SELECT 1 FROM (SELECT percentage - lag(percentage) OVER (PARTITION BY course_id ORDER BY released_at) AS up
                                       FROM v_exam_results WHERE student_id = @studentId) x WHERE x.up >= b.criteria_value)
                    ELSE false END
                """,
                new { studentId }
            )
        ).ToList();
        foreach (var code in met)
        {
            var badge = await conn.QuerySingleAsync<(int Id, string Name)>(
                "SELECT id, name FROM badges WHERE code = @code",
                new { code }
            );
            await GiveBadgeAsync(conn, studentId, code, badge.Id, badge.Name);
        }
    }

    /// <summary>Marks today as a learning day and makes the streak longer (or starts it again).</summary>
    private static async Task UpdateStreakAsync(NpgsqlConnection conn, int studentId)
    {
        await conn.ExecuteAsync(
            $"""
            INSERT INTO learning_days (student_id, day) VALUES (@studentId, {Today})
            ON CONFLICT (student_id, day) DO UPDATE SET activities = learning_days.activities + 1
            """,
            new { studentId }
        );
        var s = await conn.QuerySingleOrDefaultAsync<(int Current, int Longest, DateOnly? Last)?>(
            "SELECT current_streak, longest_streak, last_activity_date FROM streaks WHERE student_id = @studentId",
            new { studentId }
        );
        var today = await conn.ExecuteScalarAsync<DateOnly>($"SELECT {Today}");
        var (current, longest) = EngagementRules.NextStreak(s?.Current ?? 0, s?.Longest ?? 0, s?.Last, today);
        await conn.ExecuteAsync(
            """
            INSERT INTO streaks (student_id, current_streak, longest_streak, last_activity_date) VALUES (@studentId, @current, @longest, @today)
            ON CONFLICT (student_id) DO UPDATE SET current_streak = @current, longest_streak = @longest, last_activity_date = @today
            """,
            new
            {
                studentId,
                current,
                longest,
                today = today.ToDateTime(TimeOnly.MinValue),
            }
        );
    }

    /// <summary>Gives the badge once, adds bonus XP for the 7-day streak, and tells the student.</summary>
    private async Task GiveBadgeAsync(NpgsqlConnection conn, int studentId, string code, int badgeId, string badgeName)
    {
        var inserted = await conn.ExecuteAsync(
            "INSERT INTO student_badges (student_id, badge_id) VALUES (@studentId, @badgeId) ON CONFLICT DO NOTHING",
            new { studentId, badgeId }
        );
        if (inserted == 0)
            return;
        if (code == "SEVEN_DAY_LEARNER")
            await conn.ExecuteAsync(
                """
                INSERT INTO point_transactions (student_id, activity, source_type, source_id, points, description)
                VALUES (@studentId, 'BADGE_BONUS', 'BADGE', @badgeId, 30, '7-day streak bonus') ON CONFLICT DO NOTHING
                """,
                new { studentId, badgeId }
            );
        await notifications.NotifyAsync(
            studentId,
            new NotificationRequest(
                "ACHIEVEMENT",
                "New badge!",
                $"You earned the \"{badgeName}\" badge.",
                "/student/achievements",
                "BADGE",
                badgeId
            )
        );
    }
}

/// <summary>After results are released, check result-based badges (Quiz Master, Improving Student).</summary>
public sealed class EngagementOnResults(
    NpgsqlDataSource db, IEngagementService engagement, ILogger<EngagementOnResults> logger
) : IResultsReleasedHandler
{
    public async Task HandleAsync(ResultsReleased e)
    {
        if (engagement is not EngagementService real)
            return;
        await using var conn = await db.OpenConnectionAsync();
        foreach (var id in e.StudentIds)
        {
            try
            {
                await real.CheckBadgesAsync(conn, id);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Badge check failed after exam {ExamId}", e.ExamId);
            }
        }
    }
}

/// <summary>Every hour: a reminder to students 24 hours before each scheduled exam (sent once per exam).</summary>
public sealed class ExamReminderService(IServiceScopeFactory scopes, ILogger<ExamReminderService> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
        do
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
                var notify = scope.ServiceProvider.GetRequiredService<INotificationService>();
                await using var conn = await db.OpenConnectionAsync(stoppingToken);
                var due = await conn.QueryAsync<(int ExamId, int CourseId, string Title, DateTime StartsAt)>(
                    """
                    INSERT INTO exam_reminders (exam_id)
                    SELECT exam_id FROM v_upcoming_exams WHERE starts_at > now() AND starts_at <= now() + interval '24 hours'
                    ON CONFLICT DO NOTHING
                    RETURNING exam_id, (SELECT course_id FROM v_upcoming_exams u WHERE u.exam_id = exam_reminders.exam_id),
                              (SELECT title FROM v_upcoming_exams u WHERE u.exam_id = exam_reminders.exam_id),
                              (SELECT starts_at FROM v_upcoming_exams u WHERE u.exam_id = exam_reminders.exam_id)
                    """
                );
                foreach (var e in due)
                    await notify.NotifyCourseStudentsAsync(
                        e.CourseId,
                        new NotificationRequest(
                            "EXAM",
                            "Exam tomorrow",
                            $"{e.Title} starts {e.StartsAt:yyyy-MM-dd HH:mm} UTC. Check your readiness and revise weak topics.",
                            "/student/readiness",
                            "EXAM",
                            e.ExamId,
                            Email: true
                        )
                    );
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Exam reminder job failed; will retry in an hour");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
