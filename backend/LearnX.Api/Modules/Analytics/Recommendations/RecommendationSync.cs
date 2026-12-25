namespace LearnX.Api.Modules.Analytics;

/// <summary>Keeps the student's recommendations up to date with their newest results.</summary>
public sealed class RecommendationSync(
    AnalyticsService analyticsService, StudentContext studentContext, NpgsqlDataSource db,
    RecommendationReader recommendationReader
)
{
    /// <summary>
    /// Brings the student's NEW recommendations in line with their current topic status: adds missing ones, updates priority/reason,
    /// and removes NEW ones for topics that no longer need them. DONE/DISMISSED history is kept, and that advice
    /// is not given again until the topic has a newer result.
    /// </summary>
    public async Task SyncRecommendationsAsync(int studentId)
    {
        var outcomes = await analyticsService.OutcomesAsync(studentId);
        var topics = AnalyticsRules.Topics(outcomes, await analyticsService.SettingsAsync());
        var soon = (await studentContext.UpcomingExamsAsync(studentId))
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

        var closed = await recommendationReader.ClosedAtAsync(studentId);
        var wanted = topics
            .SelectMany(t =>
                RecommendationRules
                    .RecommendationsFor(t)
                    .Where(r =>
                        RecommendationRules.ShouldSuggest(
                            closed.TryGetValue((t.TopicId, r.Type), out var at) ? at : null,
                            t.LastAssessedAt
                        )
                    )
                    .Select(r =>
                        (
                            t.TopicId,
                            t.CourseId,
                            r.Type,
                            r.Reason,
                            Priority: RecommendationRules.Priority(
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
        int studentId,
        List<(int TopicId, int CourseId, string Type, string Reason, string Priority)> wanted
    )
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        foreach (var w in wanted)
            await conn.ExecuteAsync(
                """
                INSERT INTO recommendations (student_id, course_id, topic_id, rec_type, priority, reason)
                VALUES (@studentId, @CourseId, @TopicId, @Type, @Priority, @Reason)
                ON CONFLICT (student_id, topic_id, rec_type) WHERE status = 'NEW' DO UPDATE
                SET priority = EXCLUDED.priority, reason = EXCLUDED.reason
                """,
                new { studentId, w.CourseId, w.TopicId, w.Type, w.Priority, w.Reason },
                tx
            );
        var keep = wanted.Select(w => $"{w.TopicId}:{w.Type}").ToArray();
        await conn.ExecuteAsync(
            """
            DELETE FROM recommendations WHERE student_id = @studentId AND status = 'NEW'
              AND NOT (topic_id::text || ':' || rec_type = ANY(@keep))
            """,
            new { studentId, keep },
            tx
        );
        await tx.CommitAsync();
    }
}
