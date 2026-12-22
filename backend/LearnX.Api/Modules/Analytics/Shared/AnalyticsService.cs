namespace LearnX.Api.Modules.Analytics;

/// <summary>Reads the numbers that all analytics pages use: settings, answers, results and practice.</summary>
public sealed class AnalyticsService(NpgsqlDataSource db)
{
    /// <summary>The analytics settings, or the standard ones.</summary>
    public async Task<AnalyticsSettings> SettingsAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<AnalyticsSettings>(
            """
            SELECT weak_max AS WeakMax, needs_improvement_max AS NeedsImprovementMax, good_max AS GoodMax,
                w_topic AS WTopic, w_recent AS WRecent, w_practice AS WPractice, weak_penalty AS WeakPenalty
            FROM analytics_settings WHERE id = 1
            """
        ) ?? AnalyticsSettings.Default;
    }

    /// <summary>Every marked answer of the student from released exams.</summary>
    public async Task<List<Outcome>> OutcomesAsync(int studentId, int? courseId = null, int? topicId = null)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<Outcome>(
                """
                SELECT o.topic_id, t.name AS topic_name, o.course_id, c.title AS course_title, o.question_id,
                    o.exam_id, o.difficulty, o.question_type, o.max_marks, o.marks_awarded, o.is_correct,
                    o.released_at
                FROM v_question_outcomes o JOIN course_topics t ON t.id = o.topic_id
                JOIN courses c ON c.id = o.course_id
                WHERE o.student_id = @studentId AND (@courseId::int IS NULL OR o.course_id = @courseId)
                  AND (@topicId::int IS NULL OR o.topic_id = @topicId)
                  AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = o.student_id
                      AND e.course_id = o.course_id AND e.status = 'ACTIVE')
                """,
                new { studentId, courseId, topicId }
            )
        ).AsList();
    }

    /// <summary>How well the student knows each topic.</summary>
    public async Task<List<TopicPerformance>> TopicsAsync(int studentId, int? courseId = null) =>
        AnalyticsRules.Topics(await OutcomesAsync(studentId, courseId), await SettingsAsync());

    /// <summary>The student's released exam results.</summary>
    public async Task<List<ExamResultRow>> ResultsAsync(int studentId, int? courseId = null)
    {
        await using var conn = await db.OpenConnectionAsync();
        return (
            await conn.QueryAsync<ExamResultRow>(
                """
                SELECT r.exam_id, r.exam_title AS title, r.exam_type, r.course_id, c.title AS course_title,
                    r.percentage, r.released_at
                FROM v_exam_results r JOIN courses c ON c.id = r.course_id
                WHERE r.student_id = @studentId AND (@courseId::int IS NULL OR r.course_id = @courseId)
                  AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = r.student_id
                      AND e.course_id = r.course_id AND e.status = 'ACTIVE')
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
              AND (@courseId::int IS NULL OR course_id = @courseId)
                AND (@topicId::int IS NULL OR topic_id = @topicId)
            """,
            new { studentId, courseId, topicId, days }
        );
    }
}

/// <summary>One released exam result.</summary>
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
