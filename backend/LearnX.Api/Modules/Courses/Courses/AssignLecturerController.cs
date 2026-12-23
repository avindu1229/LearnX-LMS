using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Courses;

/// <summary>An admin puts a lecturer into a course (for example Physics), with the classes the lecturer needs.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Admin)]
public sealed class AssignLecturerController(
    CourseCreator courseCreator, LecturerOptionsStore lecturers, SubjectStore subjects, CourseStore courseStore,
    INotificationService notifications, IActivityLogger activity
) : ControllerBase
{
    /// <summary>GET /api/admin/lecturer-options: the lecturers who can teach a course.</summary>
    [HttpGet("lecturer-options")]
    public async Task<IReadOnlyList<PersonRef>> LecturerOptions() => await lecturers.ActiveAsync();

    /// <summary>POST /api/admin/courses: puts the chosen lecturer into the course.</summary>
    [HttpPost("courses")]
    public async Task<IActionResult> Assign(AssignLecturerInput input)
    {
        if (await subjects.SubjectAsync(input.SubjectId) is not { } subject)
            return this.Error(400, "Choose a course.");
        if ((await lecturers.ActiveAsync()).All(l => l.Id != input.LecturerId))
            return this.Error(400, "Choose an active lecturer.");
        if (input.Classes.Any(kind => !ClassNames.All.ContainsKey(kind)))
            return this.Error(400, "Choose theory, revision or paper.");
        if (await courseCreator.CreateAsync(input, subject.Name) is not int id)
            return this.Error(409, "This lecturer already teaches this course and grade.", ErrorCodes.Duplicate);

        var course = (await courseStore.CourseAsync(id))!;
        await TellLecturerAsync(course);
        await activity.LogAsync(
            User.GetUserId(), "COURSE_CREATED", $"{course.LecturerName} was assigned to {course.Title}"
        );
        return StatusCode(201, course.ToSummary());
    }

    /// <summary>Tells the lecturer about the new course, with a link to it.</summary>
    private Task TellLecturerAsync(CourseRow course) =>
        notifications.NotifyAsync(
            course.LecturerId,
            new NotificationRequest(
                "COURSE",
                "You have a new course",
                $"You now teach {course.Title}. Add topics and materials, then publish it.",
                $"/courses/{course.Id}",
                "COURSE",
                course.Id
            )
        );
}
