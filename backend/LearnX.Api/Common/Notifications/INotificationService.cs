namespace LearnX.Api.Common.Notifications;

/// <summary>
/// A notification with more detail (API_CONTRACT.md §5.3). Category values: see the contract §3.3.
/// Never put marks or data of another person in it: it can also go out as an email.
/// </summary>
public sealed record NotificationRequest(
    string Category, // e.g. COURSE, EXAM, RESULT, PAYMENT, SYSTEM
    string Title, // max 150
    string Message, // max 1000
    string? Link = null, // frontend path, e.g. "/courses/12"
    string? ReferenceType = null, // EXAM, RESULT, COURSE, MATERIAL, ANNOUNCEMENT, PAYMENT, BADGE, RECOMMENDATION
    int? ReferenceId = null,
    bool Email = false
); // also email if the user's preference allows

/// <summary>
/// Send an in-app notification from any module (owner: M5). Example:
///     await notifications.NotifyAsync(studentId, "Result released", "Your Quiz 1 result is ready.", "/student/results");
///     await notifications.NotifyCourseStudentsAsync(courseId, new NotificationRequest("COURSE", "New material", "Week 3 notes were added.", $"/courses/{courseId}"));
/// With Email: true it is also sent by email, when the user wants emails of that kind.
/// </summary>
public interface INotificationService
{
    /// <summary>Sends a notification to one user.</summary>
    Task NotifyAsync(int userId, string title, string message, string? link = null);
    Task NotifyAsync(int userId, NotificationRequest request);

    /// <summary>Sends the same notification to many users.</summary>
    Task NotifyManyAsync(IEnumerable<int> userIds, NotificationRequest request);

    /// <summary>Every student with an ACTIVE enrolment in the course.</summary>
    Task NotifyCourseStudentsAsync(int courseId, NotificationRequest request);
}
