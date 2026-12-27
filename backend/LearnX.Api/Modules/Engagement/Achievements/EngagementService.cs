using LearnX.Api.Common.Engagement;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Gives XP when a student learns something. Every activity counts only once.</summary>
public sealed class EngagementService(NpgsqlDataSource db, BadgeService badgeService, ILogger<EngagementService> logger)
    : IEngagementService
{
    /// <summary>Saves that a student did something useful, and gives the XP for it.</summary>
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
                INSERT INTO point_transactions (student_id, activity, source_type, source_id, course_id, points,
                    description)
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

            await StreakSaver.UpdateAsync(conn, studentId);
            await badgeService.CheckBadgesAsync(conn, studentId);
        }
        catch (Exception ex)
        {
            // Engagement must never break the action that triggered it (submitting an exam, finishing a lesson...).
            logger.LogWarning(ex, "Engagement update failed for {Activity}", activity);
        }
    }
}
