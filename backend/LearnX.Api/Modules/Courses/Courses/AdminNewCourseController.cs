using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Courses;

/// <summary>An admin opens a new course and gives it to a lecturer. The lecturer then adds the content.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Admin)]
public sealed class AdminNewCourseController(
    CourseCreator courseCreator, LecturerOptionsStore lecturers, CourseStore courseStore,
    INotificationService notifications, IActivityLogger activity
) : ControllerBase
{
    /// <summary>GET /api/admin/lecturer-options: the lecturers who can get a course.</summary>
    [HttpGet("lecturer-options")]
    public async Task<IReadOnlyList<PersonRef>> LecturerOptions() => await lecturers.ActiveAsync();

    /// <summary>POST /api/admin/courses: a new course for the chosen lecturer.</summary>
    [HttpPost("courses")]
    public async Task<IActionResult> Create(AdminCourseInput input)
    {
        if ((await lecturers.ActiveAsync()).All(l => l.Id != input.LecturerId))
            return this.Error(400, "Choose an active lecturer.");
        try
        {
            if (await courseCreator.CreateAsync(input.Course, input.LecturerId) is not int id)
                return this.Error(400, "Choose a subject.");
            var course = (await courseStore.CourseAsync(id))!;
            await TellLecturerAsync(course);
            await activity.LogAsync(User.GetUserId(), "COURSE_CREATED", $"Course {course.CourseCode} created");
            return StatusCode(201, course.ToSummary());
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "This course code is already used.", ErrorCodes.Duplicate);
        }
    }

    /// <summary>Tells the lecturer about the new course, with a link to it.</summary>
    private Task TellLecturerAsync(CourseRow course) =>
        notifications.NotifyAsync(
            course.LecturerId,
            new NotificationRequest(
                "COURSE",
                "You have a new course",
                $"{course.Title} is ready for you. Add topics and materials, then publish it.",
                $"/courses/{course.Id}",
                "COURSE",
                course.Id
            )
        );
}
