using System.ComponentModel.DataAnnotations;
using Dapper;
using LearnX.Api.Common.Ai;
using LearnX.Api.Common.Engagement;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using LearnX.Api.Modules.Courses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Npgsql;

namespace LearnX.Api.Modules.Analytics;

public sealed record RecStatusInput([Required, RegularExpression("^(DONE|DISMISSED)$")] string Status);

public sealed record StudyPlanInput(
    int? CourseId,
    int? ExamId,
    [Range(3, 14)] int Days,
    [Range(15, 240)] int MinutesPerDay,
    bool UseAi
);

public sealed record PlanItemInput([Required, RegularExpression("^(TODO|DONE|SKIPPED)$")] string Status);

public sealed record AssistantInput([Required, StringLength(500, MinimumLength = 3)] string Question, int? CourseId);

/// <summary>
/// Module 4, student side (API_CONTRACT.md §9.2): performance, topics, recommendations, next action, study plan,
/// exam readiness and the AI assistant. A student only ever sees their own numbers.
/// </summary>
[ApiController]
[Route("api/me")]
[Authorize(Roles = Roles.Student)]
public sealed class StudentAnalyticsController(
    NpgsqlDataSource db, AnalyticsService analytics, CourseAccess access, IEngagementService engagement,
    IAiService ai
) : ControllerBase
{
    private const string Note = "Topic percentages are learning indicators from released exams, not official marks.";

    [HttpGet("performance")]
    public async Task<IActionResult> Performance([FromQuery] int? courseId)
    {
        var me = User.GetUserId();
        var results = await analytics.ResultsAsync(me, courseId);
        var (trend, change) = AnalyticsRules.Trend(results.Select(r => r.Percentage).ToList());
        return Ok(
            new
            {
                overallPercentage = results.Count > 0
                    ? Math.Round(results.Average(r => r.Percentage), 1)
                    : (decimal?)null,
                assessmentCount = results.Count,
                trend,
                change,
                history = results.Select(r => new
                {
                    r.ExamId, title = r.Title, r.ExamType, r.CourseId, r.CourseTitle, r.Percentage,
                    r.ReleasedAt,
                }),
                courses = results
                    .GroupBy(r => (r.CourseId, r.CourseTitle))
                    .Select(g => new
                    {
                        courseId = g.Key.CourseId,
                        title = g.Key.CourseTitle,
                        percentage = Math.Round(g.Average(r => r.Percentage), 1),
                        assessmentCount = g.Count(),
                    }),
                note = Note,
            }
        );
    }

    [HttpGet("topics")]
    public async Task<IActionResult> Topics([FromQuery] int? courseId, [FromQuery] string? status)
    {
        var topics = await analytics.TopicsAsync(User.GetUserId(), courseId);
        return Ok(string.IsNullOrWhiteSpace(status) ? topics : topics.Where(t => t.Status == status));
    }

    [HttpGet("topics/{topicId:int}")]
    public async Task<IActionResult> Topic(int topicId)
    {
        var me = User.GetUserId();
        var courseId = await access.GetCourseIdForTopicAsync(topicId);
        if (courseId is null || !await access.IsEnrolledAsync(courseId.Value, me))
            return NotFound();
        var outcomes = await analytics.OutcomesAsync(me, courseId, topicId);
        var settings = await analytics.SettingsAsync();
        var perf = AnalyticsRules.Topics(outcomes, settings).FirstOrDefault();
        await using var conn = await db.OpenConnectionAsync();
        var topicName = await conn.ExecuteScalarAsync<string>(
            "SELECT name FROM course_topics WHERE id = @topicId",
            new { topicId }
        );
        var (pa, pc) = await analytics.PracticeAsync(me, courseId, topicId, 3650);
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
                resources = await analytics.ResourcesAsync(topicId, await analytics.LanguageAsync(me)),
                note = Note,
            }
        );
    }

    [HttpGet("recommendations")]
    public async Task<IActionResult> Recommendations([FromQuery] int? courseId, [FromQuery] string? status)
    {
        var me = User.GetUserId();
        await analytics.SyncRecommendationsAsync(me);
        return Ok(await RecsAsync(me, courseId, string.IsNullOrWhiteSpace(status) ? "NEW" : status, null));
    }

    [HttpPost("recommendations/{id:int}/status")]
    public async Task<IActionResult> RecommendationStatus(int id, RecStatusInput input)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var row = await conn.QuerySingleOrDefaultAsync<(int CourseId, string Status)?>(
            "SELECT course_id, status FROM recommendations WHERE id = @id AND student_id = @me",
            new { id, me }
        );
        if (row is null)
            return NotFound();
        if (row.Value.Status != "NEW")
            return this.Error(409, "This recommendation is already closed.", ErrorCodes.InvalidState);
        await conn.ExecuteAsync(
            "UPDATE recommendations SET status = @Status, done_at = now() WHERE id = @id",
            new { id, input.Status }
        );
        if (input.Status == "DONE")
            await engagement.RecordActivityAsync(
                me, LearningActivity.RecommendationDone, "RECOMMENDATION", id, row.Value.CourseId
            );
        return Ok((await RecsAsync(me, null, null, id)).Single());
    }

    /// <summary>"What should I study now?": the single most useful next step, with links.</summary>
    [HttpGet("next-action")]
    public async Task<IActionResult> NextAction([FromQuery] int? courseId)
    {
        var me = User.GetUserId();
        await analytics.SyncRecommendationsAsync(me);
        var top = (await RecsAsync(me, courseId, "NEW", null)).FirstOrDefault();
        if (top is null)
            return Ok(new { action = (object?)null });
        var topics = await analytics.TopicsAsync(me, top.CourseId);
        var perf = topics.FirstOrDefault(t => t.TopicId == top.TopicId);
        var upcoming = (await analytics.UpcomingExamsAsync(me)).FirstOrDefault(e => e.TopicIds.Contains(top.TopicId));
        var reasons = new List<string> { top.Reason };
        if (upcoming is not null)
            reasons.Add($"\"{upcoming.Title}\" covers this topic ({upcoming.StartsAt:dd MMM}).");
        return Ok(
            new
            {
                action = new
                {
                    top.CourseId,
                    top.TopicId,
                    top.TopicName,
                    percentage = perf?.Percentage,
                    top.Priority,
                    reasons,
                    steps = StepsFor(top.CourseId, top.TopicId),
                },
            }
        );
    }

    [HttpGet("study-plan")]
    public async Task<IActionResult> StudyPlan()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int?>(
            "SELECT id FROM study_plans WHERE student_id = @me AND status = 'ACTIVE'",
            new { me }
        );
        return Ok(new { plan = id is null ? null : await PlanAsync(conn, id.Value) });
    }

    /// <summary>Builds a new plan by rules (weak topics first, mock exam the day before the exam). The previous plan is archived.</summary>
    [HttpPost("study-plan")]
    public async Task<IActionResult> CreateStudyPlan(StudyPlanInput input)
    {
        var me = User.GetUserId();
        int? courseId = input.CourseId;
        DateOnly? examDate = null;
        string? examTitle = null;
        if (input.ExamId is { } examId)
        {
            var exam = (await analytics.UpcomingExamsAsync(me)).FirstOrDefault(e => e.ExamId == examId);
            if (exam is null)
                return NotFound();
            courseId = exam.CourseId;
            examDate = DateOnly.FromDateTime(exam.StartsAt);
            examTitle = exam.Title;
        }
        if (courseId is null)
            return this.Error(400, "Choose a course or an exam.");
        if (!await access.IsEnrolledAsync(courseId.Value, me))
            return NotFound();

        await using var conn = await db.OpenConnectionAsync();
        var topics = await TopicsToStudyAsync(conn, me, courseId.Value);
        if (topics.Count == 0)
            return this.Error(400, "This course has no topics yet.");
        var start = DateOnly.FromDateTime(DateTime.UtcNow);
        var items = StudyPlanRules.BuildPlan(topics, start, input.Days, input.MinutesPerDay, courseId.Value, examDate);
        var planId = await SavePlanAsync(conn, me, courseId.Value, input, start, SummaryFor(input, examTitle, topics), items);
        return StatusCode(201, await PlanAsync(conn, planId));
    }

    [HttpPut("study-plan/items/{itemId:int}")]
    public async Task<IActionResult> PlanItem(int itemId, PlanItemInput input)
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var owner = await conn.QuerySingleOrDefaultAsync<(int PlanId, int? CourseId)?>(
            """
            SELECT p.id, p.course_id FROM study_plan_items i JOIN study_plans p ON p.id = i.plan_id WHERE i.id = @itemId AND p.student_id = @me
            """,
            new { itemId, me }
        );
        if (owner is null)
            return NotFound();
        await conn.ExecuteAsync(
            "UPDATE study_plan_items SET status = @Status, done_at = CASE WHEN @Status = 'DONE' THEN now() END WHERE id = @itemId",
            new { itemId, input.Status }
        );
        if (input.Status == "DONE")
            await engagement.RecordActivityAsync(
                me, LearningActivity.StudyPlanItemDone, "STUDY_PLAN_ITEM", itemId, owner.Value.CourseId
            );
        // All done → the plan is completed.
        await conn.ExecuteAsync(
            """
            UPDATE study_plans SET status = 'COMPLETED' WHERE id = @PlanId AND status = 'ACTIVE'
              AND NOT EXISTS (SELECT 1 FROM study_plan_items WHERE plan_id = @PlanId AND status = 'TODO')
            """,
            new { owner.Value.PlanId }
        );
        return Ok(await PlanAsync(conn, owner.Value.PlanId));
    }

    /// <summary>Preparedness for one upcoming exam: a transparent formula, not a grade prediction.</summary>
    [HttpGet("exam-readiness/{examId:int}")]
    public async Task<IActionResult> Readiness(int examId)
    {
        var me = User.GetUserId();
        var exam = (await analytics.UpcomingExamsAsync(me)).FirstOrDefault(e => e.ExamId == examId);
        if (exam is null)
            return NotFound();
        var settings = await analytics.SettingsAsync();
        var topics = (await analytics.TopicsAsync(me, exam.CourseId))
            .Where(t => exam.TopicIds.Contains(t.TopicId))
            .ToList();
        var results = await analytics.ResultsAsync(me, exam.CourseId);
        var (pa, pc) = await analytics.PracticeAsync(me, exam.CourseId);
        var examOutcomes = (await analytics.OutcomesAsync(me, exam.CourseId))
            .Where(o => exam.TopicIds.Contains(o.TopicId))
            .ToList();
        decimal? topicPart = examOutcomes.Count > 0 ? AnalyticsRules.Pct(examOutcomes) : null;
        decimal? recentPart = results.Count > 0 ? Math.Round(results.TakeLast(3).Average(r => r.Percentage), 1) : null;
        decimal? practicePart = pa > 0 ? Math.Round(100m * pc / pa, 1) : null;
        var weak = topics.Count(t => t.Status == "WEAK");
        var (readiness, level) = AnalyticsRules.Readiness(topicPart, recentPart, practicePart, weak, settings);
        var untested = exam.TopicIds.Length - topics.Count;
        var advice = AdviceFor(topics, untested, hasPractice: practicePart is not null);
        return Ok(
            new
            {
                examId,
                examTitle = exam.Title,
                exam.StartsAt,
                readiness,
                level,
                components = new
                {
                    topicPerformance = topicPart,
                    recentPerformance = recentPart,
                    practicePerformance = practicePart,
                    weakTopicPenalty = weak * settings.WeakPenalty,
                },
                topics,
                advice,
                calculatedAt = DateTime.UtcNow,
                note = "Preparedness indicator, not a prediction of your grade.",
            }
        );
    }

    /// <summary>AI explains the student's own numbers. The AI sees only numbers, topic names and dates: never names or ids.</summary>
    [HttpPost("assistant")]
    [EnableRateLimiting("ai")]
    public async Task<IActionResult> Assistant(AssistantInput input)
    {
        var me = User.GetUserId();
        var (facts, basedOn) = await CollectFactsAsync(me, input.CourseId);
        var lang = await analytics.LanguageAsync(me);
        var system =
            "You are a friendly study coach for a Sri Lankan school student. Use only the facts given. Be encouraging and specific, "
            + "under 150 words, with 2-4 short bullet points of next steps. Never invent marks. "
            + AiPrompts.Language(lang);
        var result = await ai.RunAsync(
            me,
            User.GetRole(),
            new AiRequest(
                AiFeature.Assistant,
                system,
                $"Facts:\n{string.Join("\n", facts)}\n\nQuestion: {input.Question.Trim()}",
                MaxOutputTokens: 600
            )
        );
        return Ok(new { answer = result.Text, basedOn });
    }

    // ---------- helpers ----------

    private static DateTime Day(DateOnly d) => d.ToDateTime(TimeOnly.MinValue);

    public sealed record RecDto(
        int Id, int CourseId, int TopicId, string TopicName, string Type, string Priority,
        string Reason, string Status, IReadOnlyList<LearningResource> Resources, DateTime CreatedAt
    );

    private async Task<List<RecDto>> RecsAsync(int me, int? courseId, string? status, int? id)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = (
            await conn.QueryAsync<(
                int Id, int CourseId, int TopicId, string TopicName, string Type, string Priority,
                string Reason, string Status, DateTime CreatedAt
            )>(
                """
                SELECT r.id, r.course_id, r.topic_id, t.name, r.rec_type, r.priority, r.reason, r.status, r.created_at
                FROM recommendations r JOIN course_topics t ON t.id = r.topic_id
                WHERE r.student_id = @me AND (@courseId::int IS NULL OR r.course_id = @courseId) AND (@status::text IS NULL OR r.status = @status)
                  AND (@id::int IS NULL OR r.id = @id)
                ORDER BY CASE r.priority WHEN 'HIGH' THEN 0 WHEN 'MEDIUM' THEN 1 ELSE 2 END, r.created_at DESC, r.id
                LIMIT 30
                """,
                new { me, courseId, status, id }
            )
        ).ToList();
        var lang = await analytics.LanguageAsync(me);
        var list = new List<RecDto>();
        foreach (var r in rows)
            list.Add(
                new(
                    r.Id,
                    r.CourseId,
                    r.TopicId,
                    r.TopicName,
                    r.Type,
                    r.Priority,
                    r.Reason,
                    r.Status,
                    await analytics.ResourcesAsync(r.TopicId, lang),
                    r.CreatedAt
                )
            );
        return list;
    }

    private static async Task<object> PlanAsync(NpgsqlConnection conn, int planId)
    {
        var p = await conn.QuerySingleAsync(
            """
            SELECT p.id, p.course_id, c.title AS course_title, p.exam_id, p.start_date, p.end_date, p.minutes_per_day, p.status, p.summary, p.ai_worded
            FROM study_plans p LEFT JOIN courses c ON c.id = p.course_id WHERE p.id = @planId
            """,
            new { planId }
        );
        var items = await conn.QueryAsync(
            """
            SELECT i.id, i.item_date, i.topic_id, t.name AS topic_name, i.activity, i.activity_type, i.duration_minutes, i.priority, i.status, i.link
            FROM study_plan_items i LEFT JOIN course_topics t ON t.id = i.topic_id WHERE i.plan_id = @planId ORDER BY i.item_date, i.id
            """,
            new { planId }
        );
        return new
        {
            id = (int)p.id,
            courseId = (int?)p.course_id,
            courseTitle = (string?)p.course_title,
            examId = (int?)p.exam_id,
            startDate = (DateOnly)p.start_date,
            endDate = (DateOnly)p.end_date,
            minutesPerDay = (int)p.minutes_per_day,
            status = (string)p.status,
            summary = (string)p.summary,
            aiWorded = (bool)p.ai_worded,
            items = items.Select(i => new
            {
                id = (int)i.id,
                date = (DateOnly)i.item_date,
                topicId = (int?)i.topic_id,
                topicName = (string?)i.topic_name,
                activity = (string)i.activity,
                activityType = (string)i.activity_type,
                durationMinutes = (int)i.duration_minutes,
                priority = (string)i.priority,
                status = (string)i.status,
                link = (string?)i.link,
            }),
        };
    }

    /// <summary>The four study steps for a topic. Each one links to the page where the student can do it.</summary>
    private static object[] StepsFor(int courseId, int topicId) =>
        [
            Step("READ", "Read the topic notes", $"/courses/{courseId}"),
            Step("ASK_TUTOR", "Ask the AI tutor what is unclear", $"/ask-my-course?course={courseId}"),
            Step("PRACTICE", "Do 5 practice questions", $"/practice?course={courseId}&topic={topicId}"),
            Step("FLASHCARDS", "Review flashcards", "/flashcards"),
        ];

    /// <summary>One step of the next action.</summary>
    private static object Step(string kind, string label, string link) => new { kind, label, link };

    /// <summary>All topics of the course, lowest score first. A topic that was never tested still gets study time.</summary>
    private async Task<List<PlanTopic>> TopicsToStudyAsync(NpgsqlConnection conn, int me, int courseId)
    {
        var scores = (await analytics.TopicsAsync(me, courseId)).ToDictionary(t => t.TopicId);
        var topics = await conn.QueryAsync<(int Id, string Name)>(
            "SELECT id, name FROM course_topics WHERE course_id = @courseId ORDER BY order_no",
            new { courseId }
        );
        return topics
            .Select(t =>
                scores.TryGetValue(t.Id, out var score)
                    ? new PlanTopic(t.Id, t.Name, score.Status, score.Percentage)
                    : new PlanTopic(t.Id, t.Name, "NEEDS_IMPROVEMENT", null)
            )
            .OrderBy(t => t.Percentage ?? 60)
            .ToList();
    }

    /// <summary>One sentence that tells the student what the plan is about.</summary>
    private static string SummaryFor(StudyPlanInput input, string? examTitle, List<PlanTopic> topics)
    {
        var title = examTitle is null ? $"{input.Days}-day plan" : $"Plan for \"{examTitle}\"";
        var weak = topics.Where(t => t.Status == "WEAK").Select(t => t.TopicName).ToList();
        var focus =
            weak.Count > 0
                ? $"Most time goes to your weak topics: {string.Join(", ", weak.Take(3))}."
                : "It rotates through every topic, starting with your lowest.";
        return $"{title}, {input.MinutesPerDay} minutes a day. {focus}";
    }

    /// <summary>Archives the old plan and saves the new one with its daily items, in one transaction.</summary>
    private static async Task<int> SavePlanAsync(
        NpgsqlConnection conn, int me, int courseId, StudyPlanInput input, DateOnly start, string summary,
        List<PlanItem> items
    )
    {
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            "UPDATE study_plans SET status = 'ARCHIVED' WHERE student_id = @me AND status = 'ACTIVE'",
            new { me },
            tx
        );
        var lastDay = items.Count > 0 ? items.Max(i => i.Date) : start;
        var planId = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO study_plans (student_id, course_id, exam_id, start_date, end_date, minutes_per_day, summary)
            VALUES (@me, @courseId, @ExamId, @start, @end, @MinutesPerDay, @summary) RETURNING id
            """,
            new { me, courseId, input.ExamId, start = Day(start), end = Day(lastDay), input.MinutesPerDay, summary },
            tx
        );
        foreach (var i in items)
            await conn.ExecuteAsync(
                """
                INSERT INTO study_plan_items
                       (plan_id, item_date, topic_id, activity, activity_type, duration_minutes, priority, link)
                VALUES (@planId, @Date, @TopicId, @Activity, @ActivityType, @DurationMinutes, @Priority, @Link)
                """,
                new
                {
                    planId, Date = Day(i.Date), i.TopicId, i.Activity, i.ActivityType, i.DurationMinutes,
                    i.Priority, i.Link,
                },
                tx
            );
        await tx.CommitAsync();
        return planId;
    }

    /// <summary>Short tips for the exam: weak topics first, then untested topics and practice.</summary>
    private static List<string> AdviceFor(List<TopicPerformance> topics, int untested, bool hasPractice)
    {
        var advice = new List<string>();
        foreach (var t in topics.Where(t => t.Status is "WEAK" or "NEEDS_IMPROVEMENT").Take(3))
            advice.Add($"Revise {t.TopicName} ({t.Percentage}%) and do practice questions on it.");
        if (untested > 0)
            advice.Add($"{untested} topic(s) in this exam have no results yet: try practice questions on them.");
        if (!hasPractice)
            advice.Add("Do some practice sets: they raise your readiness and show what to revise.");
        if (advice.Count == 0)
            advice.Add("You look ready. Keep revising with flashcards.");
        return advice;
    }

    /// <summary>Collects the student's own numbers as sentences for the AI, and a list of what they are based on.</summary>
    private async Task<(List<string> Facts, List<string> BasedOn)> CollectFactsAsync(int me, int? courseId)
    {
        var results = await analytics.ResultsAsync(me, courseId);
        var topics = await analytics.TopicsAsync(me, courseId);
        var exams = (await analytics.UpcomingExamsAsync(me))
            .Where(e => courseId is null || e.CourseId == courseId)
            .Take(3)
            .ToList();
        var facts = new List<string>();
        var basedOn = new List<string>();
        if (results.Count > 0)
        {
            var lines = results.TakeLast(5).Select(r => $"{r.Title} {r.Percentage}% ({r.ReleasedAt:dd MMM})");
            facts.Add("Recent exam results: " + string.Join("; ", lines));
            basedOn.Add($"{results.Count} released results");
        }
        if (topics.Count > 0)
        {
            var lines = topics
                .Take(10)
                .Select(t => $"{t.TopicName} {t.Percentage}% {t.Status.Replace('_', ' ').ToLowerInvariant()}");
            facts.Add("Topic performance: " + string.Join("; ", lines));
            basedOn.Add($"{topics.Count} topics");
        }
        if (exams.Count > 0)
        {
            facts.Add("Upcoming exams: " + string.Join("; ", exams.Select(e => $"{e.Title} on {e.StartsAt:dd MMM}")));
            basedOn.Add($"{exams.Count} upcoming exams");
        }
        if (facts.Count == 0)
            facts.Add("The student has no released exam results yet.");
        return (facts, basedOn);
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
            questionId = (int)m.question_id, text = (string)m.text,
            examTitle = (string)m.exam_title, date = (DateTime)m.released_at,
        });
    }
}
