using LearnX.Api.Common.Email;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Modules.Engagement;

namespace LearnX.Tests.Modules;

/// <summary>Module 5: the 7-day bonus, the notification emails and the reminder time.</summary>
public class EngagementNotificationTests
{
    [Theory]
    [InlineData(6, null)]
    [InlineData(7, 20261228)]
    [InlineData(8, null)]
    [InlineData(14, null)]
    public void Streak_bonus_comes_on_day_7_only(int streak, int? id) =>
        Assert.Equal(id, EngagementRules.StreakBonusId(streak, new DateOnly(2027, 1, 3)));

    [Fact]
    public void A_new_streak_gives_a_new_bonus()
    {
        var first = EngagementRules.StreakBonusId(7, new DateOnly(2026, 12, 7));
        var second = EngagementRules.StreakBonusId(7, new DateOnly(2026, 12, 20));
        Assert.NotEqual(first, second);
    }

    [Fact]
    public void Email_text_is_encoded_and_the_button_opens_LearnX()
    {
        var html = EmailTemplates.Notification("<b>Hi</b>", "a\n<script>", "/courses/5", "http://localhost:3000/");
        Assert.DoesNotContain("<script>", html);
        Assert.DoesNotContain("<b>Hi</b>", html);
        Assert.Contains("a<br>", html);
        Assert.Contains("href=\"http://localhost:3000/courses/5\"", html);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("https://evil.example")]
    [InlineData("//evil.example")]
    public void Email_has_no_button_for_other_websites(string? link) =>
        Assert.DoesNotContain("href", EmailTemplates.Notification("Title", "Text", link, "http://localhost:3000"));

    [Fact]
    public void Email_subject_is_one_line() => Assert.Equal("LearnX: A B", EmailTemplates.Subject("A\r\nB"));

    [Theory]
    [InlineData("NORMAL", false, "New announcement")]
    [InlineData("NORMAL", true, "Announcement updated")]
    [InlineData("URGENT", true, "Urgent announcement updated")]
    public void Heading_says_if_an_announcement_changed(string priority, bool changed, string heading) =>
        Assert.Equal(heading, AnnouncementNotifier.Heading(priority, changed));

    [Fact]
    public void Unknown_kind_is_saved_as_system()
    {
        Assert.Equal("SYSTEM", NotificationSql.KnownCategory("HELLO"));
        Assert.Equal("EXAM", NotificationSql.KnownCategory("EXAM"));
    }

    [Fact]
    public void Reminder_shows_the_time_in_Sri_Lanka() =>
        Assert.Equal(
            "28 Dec 2026, 09:30",
            ExamReminderService.ReminderTime(new DateTime(2026, 12, 28, 4, 0, 0, DateTimeKind.Utc))
        );
}
