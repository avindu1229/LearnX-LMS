using Dapper;
using LearnX.Api.Common.Events;
using LearnX.Api.Modules.Courses;
using Npgsql;

namespace LearnX.Api.Modules.Analytics;

/// <summary>
/// Module 4 data: reads M3's released outcomes (views) and M2's practice outcomes, never changes marks.
/// Only courses where the student is ACTIVE are counted.
/// </summary>
public sealed class AnalyticsService(NpgsqlDataSource db, ILearningResources resources)
{
    public async Task<AnalyticsSettings> SettingsAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<AnalyticsSettings>(
            "SELECT weak_max AS WeakMax, needs_improvement_max AS NeedsImprovementMax, good_max AS GoodMax, w_topic AS WTopic, w_recent AS WRecent, w_practice AS WPractice, weak_penalty AS WeakPenalty FROM analytics_settings WHERE id = 1"
        ) ?? AnalyticsSettings.Default;
    }

    public async Task<List<Outcome>> OutcomesAsync(int studentId, int? courseId = null, int? topicId = null)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<Outcome>(
                """
                SELECT o.topic_id, t.name AS topic_name, o.course_id, c.title AS course_title, o.question_id, o.exam_id, o.difficulty, o.question_type,
                       o.max_marks, o.marks_awarded, o.is_correct, o.released_at
                FROM v_question_outcomes o JOIN course_topics t ON t.id = o.topic_id JOIN courses c ON c.id = o.course_id
                WHERE o.student_id = @studentId AND (@courseId::int IS NULL OR o.course_id = @courseId) AND (@topicId::int IS NULL OR o.topic_id = @topicId)
                  AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = o.student_id AND e.course_id = o.course_id AND e.status = 'ACTIVE')
                """,
                new { studentId, courseId, topicId }
            )
        ).AsList();
    }

    public async Task<List<TopicPerformance>> TopicsAsync(int studentId, int? courseId = null) =>
        AnalyticsRules.Topics(await OutcomesAsync(studentId, courseId), await SettingsAsync());

    public sealed class ExamResultRow
    {
        public int ExamId { get; init; }
        public string Title { get; init; } = "";
        public string ExamType { get; init; } = "";
        public int CourseId { get; init; }
        public string CourseTitle { get; init; } = "";
        public decimal Percentage { get; init; }
        public DateTime ReleasedAt { get; init; }
    }

    public async Task<List<ExamResultRow>> ResultsAsync(int studentId, int? courseId = null)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<ExamResultRow>(
                """
                SELECT r.exam_id, r.exam_title AS title, r.exam_type, r.course_id, c.title AS course_title, r.percentage, r.released_at
                FROM v_exam_results r JOIN courses c ON c.id = r.course_id
                WHERE r.student_id = @studentId AND (@courseId::int IS NULL OR r.course_id = @courseId)
                  AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = r.student_id AND e.course_id = r.course_id AND e.status = 'ACTIVE')
                ORDER BY r.released_at
                """,
                new { studentId, courseId }
            )
        ).AsList();
    }

    /// <summary>Practice accuracy (%) over the last 14 days, or null when the student did no practice.</summary>
    public async Task<(int Attempted, int Correct)> PracticeAsync(
        int studentId, int? courseId = null, int? topicId = null, int days = 14
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleAsync<(int, int)>(
            """
            SELECT count(*)::int, count(*) FILTER (WHERE is_correct)::int FROM v_practice_outcomes
            WHERE student_id = @studentId AND checked_at > now() - make_interval(days => @days)
              AND (@courseId::int IS NULL OR course_id = @courseId) AND (@topicId::int IS NULL OR topic_id = @topicId)
            """,
            new { studentId, courseId, topicId, days }
        );
    }

    public sealed class UpcomingExam
    {
        public int ExamId { get; init; }
        public int CourseId { get; init; }
        public string Title { get; init; } = "";
        public DateTime StartsAt { get; init; }
        public int[] TopicIds { get; init; } = [];
    }

    public async Task<List<UpcomingExam>> UpcomingExamsAsync(int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<UpcomingExam>(
                """
                SELECT u.exam_id, u.course_id, u.title, u.starts_at, u.topic_ids FROM v_upcoming_exams u
                WHERE EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = @studentId AND e.course_id = u.course_id AND e.status = 'ACTIVE')
                ORDER BY u.starts_at
                """,
                new { studentId }
            )
        ).AsList();
    }

    public Task<IReadOnlyList<LearningResource>> ResourcesAsync(int topicId, string language) =>
        resources.ForTopicAsync(topicId, language, 4);

    public async Task<string> LanguageAsync(int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<string?>(
            "SELECT preferred_language FROM student_profiles WHERE user_id = @studentId",
            new { studentId }
        ) ?? "EN";
    }

    /// <summary>
    /// Brings the student's NEW recommendations in line with their current topic status: adds missing ones, updates priority/reason,
    /// and removes NEW ones for topics that no longer need them. DONE/DISMISSED history is kept.
    /// </summary>
    public async Task SyncRecommendationsAsync(int studentId)
    {
        var outcomes = await OutcomesAsync(studentId);
        var topics = AnalyticsRules.Topics(outcomes, await SettingsAsync());
        var soon = (await UpcomingExamsAsync(studentId))
            .Where(e => e.StartsAt < DateTime.UtcNow.AddDays(7))
            .SelectMany(e => e.TopicIds)
            .ToHashSet();
        // Mistakes in the latest released exam of each course.
        var latestExam = outcomes
            .GroupBy(o => o.CourseId)
            .ToDictionary(g => g.Key, g => g.OrderByDescending(o => o.ReleasedAt).First().ExamId);
        var wrongInLatest = outcomes
            .Where(o => latestExam[o.CourseId] == o.ExamId && !o.IsCorrect)
            .Select(o => o.TopicId)
            .ToHashSet();

        var wanted = topics
            .SelectMany(t =>
                AnalyticsRules
                    .RecommendationsFor(t)
                    .Select(r =>
                        (
                            t.TopicId,
                            t.CourseId,
                            r.Type,
                            r.Reason,
                            Priority: AnalyticsRules.Priority(
                                t.Status,
                                soon.Contains(t.TopicId),
                                wrongInLatest.Contains(t.TopicId)
                            )
                        )
                    )
            )
            .ToList();

        await SaveRecommendationsAsync(studentId, wanted);
    }

    /// <summary>Adds new recommendations, updates the old ones and removes those that are no longer needed.</summary>
    private async Task SaveRecommendationsAsync(
        int studentId, List<(int TopicId, int CourseId, string Type, string Reason, string Priority)> wanted
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        foreach (var w in wanted)
            await conn.ExecuteAsync(
                """
                INSERT INTO recommendations (student_id, course_id, topic_id, rec_type, priority, reason)
                VALUES (@studentId, @CourseId, @TopicId, @Type, @Priority, @Reason)
                ON CONFLICT (student_id, topic_id, rec_type) WHERE status = 'NEW' DO UPDATE SET priority = EXCLUDED.priority, reason = EXCLUDED.reason
                """,
                new { studentId, w.CourseId, w.TopicId, w.Type, w.Priority, w.Reason },
                tx
            );
        var keep = wanted.Select(w => $"{w.TopicId}:{w.Type}").ToArray();
        await conn.ExecuteAsync(
            """
            DELETE FROM recommendations WHERE student_id = @studentId AND status = 'NEW' AND NOT (topic_id::text || ':' || rec_type = ANY(@keep))
            """,
            new { studentId, keep },
            tx
        );
        await tx.CommitAsync();
    }}

/// <summary>When M3 releases results, refresh the recommendations of those students (Module 4 listens to the event).</summary>
public sealed class AnalyticsOnResults(AnalyticsService analytics, ILogger<AnalyticsOnResults> logger)
    : IResultsReleasedHandler
{
    public async Task HandleAsync(ResultsReleased e)
    {
        foreach (var studentId in e.StudentIds)
        {
            try
            {
                await analytics.SyncRecommendationsAsync(studentId);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Recommendations refresh failed for a student after exam {ExamId}", e.ExamId);
            }
        }
    }
}
