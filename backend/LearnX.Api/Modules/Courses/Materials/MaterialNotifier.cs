using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Courses;

/// <summary>Tells the students of a course that there is a new material.</summary>
public sealed class MaterialNotifier(INotificationService notifications)
{
    /// <summary>Tells the students of the course about a new material.</summary>
    public Task NotifyPublishedAsync(int courseId, int materialId, string title) =>
        notifications.NotifyCourseStudentsAsync(
            courseId,
            new NotificationRequest(
                "MATERIAL", "New material", $"New material: {title}", $"/courses/{courseId}",
                "MATERIAL", materialId
            )
        );
}
