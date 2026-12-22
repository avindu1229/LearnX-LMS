using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Everything about one topic of the student: score, mistakes and materials.</summary>
[ApiController]
[Route("api/me")]
[Authorize(Roles = Roles.Student)]
public sealed class TopicDetailController(
    CourseAccess access, AnalyticsService analyticsService, NpgsqlDataSource db,
    StudentContext studentContext
) : ControllerBase
{
    /// <summary>One topic: my marks, my trend and what to study next.</summary>
    [HttpGet("topics/{topicId:int}")]
    public async Task<IActionResult> Topic(int topicId)
    {
        var me = User.GetUserId();
        var courseId = await access.GetCourseIdForTopicAsync(topicId);
        if (courseId is null || !await access.IsEnrolledAsync(courseId.Value, me))
            return NotFound();
        var outcomes = await analyticsService.OutcomesAsync(me, courseId, topicId);
        var settings = await analyticsService.SettingsAsync();
        var perf = AnalyticsRules.Topics(outcomes, settings).FirstOrDefault();
        await using var conn = await db.OpenConnectionAsync();
        var topicName = await conn.ExecuteScalarAsync<string>(
            "SELECT name FROM course_topics WHERE id = @topicId",
            new { topicId }
        );
        var (pa, pc) = await analyticsService.PracticeAsync(me, courseId, topicId, 3650);
        // History: the topic percentage after each released exam (cumulative).
        var history = outcomes
            .Select(o => o.ReleasedAt)
            .Distinct()
            .OrderBy(d => d)
            .Select(d => new { date = d, percentage = AnalyticsRules.Pct(outcomes.Where(o => o.ReleasedAt <= d)) });
        return Ok(
            new
            {
                topicId,
                topicName,
                courseId,
                performance = perf,
                byDifficulty = outcomes
                    .GroupBy(o => o.Difficulty)
                    .Select(g => new
                    {
                        difficulty = g.Key,
                        attempted = g.Count(),
                        correct = g.Count(o => o.IsCorrect),
                    }),
                byType = outcomes
                    .GroupBy(o => o.QuestionType)
                    .Select(g => new
                    {
                        type = g.Key,
                        attempted = g.Count(),
                        correct = g.Count(o => o.IsCorrect),
                    }),
                history,
                practice = new { attempted = pa, correct = pc },
                recentMistakes = await RecentMistakesAsync(conn, me, topicId),
                resources = await studentContext.ResourcesAsync(topicId, await studentContext.LanguageAsync(me)),
                note = AnalyticsNote.Note,
            }
        );
    }

    /// <summary>The last 5 questions of this topic that the student got wrong.</summary>
    private static async Task<object> RecentMistakesAsync(NpgsqlConnection conn, int me, int topicId)
    {
        var mistakes = await conn.QueryAsync(
            """
            SELECT o.question_id, left(q.question_text, 200) AS text, e.title AS exam_title, o.released_at
            FROM v_question_outcomes o JOIN questions q ON q.id = o.question_id JOIN exams e ON e.id = o.exam_id
            WHERE o.student_id = @me AND o.topic_id = @topicId AND NOT o.is_correct
            ORDER BY o.released_at DESC LIMIT 5
            """,
            new { me, topicId }
        );
        return mistakes.Select(m => new
        {
            questionId = (int)m.question_id, text = (string)m.text, examTitle = (string)m.exam_title,
            date = (DateTime)m.released_at,
        });
    }
}
