using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Every 15 minutes: a reminder to students 24 hours before each scheduled exam (sent once per exam).</summary>
public sealed class ExamReminderService(IServiceScopeFactory scopes, ILogger<ExamReminderService> logger)
    : BackgroundService
{
    /// <summary>Runs in the background and looks for exams that start soon.</summary>
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(15));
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
                    SELECT exam_id FROM v_upcoming_exams WHERE starts_at > now()
                      AND starts_at <= now() + interval '24 hours'
                    ON CONFLICT DO NOTHING
                    RETURNING exam_id, (SELECT course_id FROM v_upcoming_exams u
                        WHERE u.exam_id = exam_reminders.exam_id),
                        (SELECT title FROM v_upcoming_exams u WHERE u.exam_id = exam_reminders.exam_id),
                        (SELECT starts_at FROM v_upcoming_exams u WHERE u.exam_id = exam_reminders.exam_id)
                    """
                );
                foreach (var e in due)
                    await notify.NotifyCourseStudentsAsync(
                        e.CourseId,
                        new NotificationRequest(
                            "EXAM",
                            "Exam in the next 24 hours",
                            $"{e.Title} starts {ReminderTime(e.StartsAt)}. Check your readiness and revise weak topics.",
                            "/student/readiness",
                            "EXAM",
                            e.ExamId,
                            Email: true
                        )
                    );
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Exam reminder job failed; will retry in 15 minutes");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    /// <summary>The start time in Sri Lanka, such as "28 Dec 2026, 09:30".</summary>
    public static string ReminderTime(DateTime startsAtUtc) =>
        TimeZoneInfo
            .ConvertTimeBySystemTimeZoneId(startsAtUtc.ToUniversalTime(), "Asia/Colombo")
            .ToString("dd MMM yyyy, HH:mm", System.Globalization.CultureInfo.InvariantCulture);
}
