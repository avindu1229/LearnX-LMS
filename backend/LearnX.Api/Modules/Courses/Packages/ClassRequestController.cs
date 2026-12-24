using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Courses;

/// <summary>A lecturer cannot add a class. They ask, and every admin gets a message with a link.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class ClassRequestController(
    CourseAccess access, CourseStore courseStore, NpgsqlDataSource db, INotificationService notifications
) : ControllerBase
{
    /// <summary>POST /api/courses/{id}/class-requests: asks the admins for one more class.</summary>
    [HttpPost("courses/{courseId:int}/class-requests")]
    public async Task<IActionResult> Ask(int courseId, ClassRequestInput input)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        var course = (await courseStore.CourseAsync(courseId))!;
        await using var conn = await db.OpenConnectionAsync();
        var admins = await conn.QueryAsync<int>("SELECT id FROM users WHERE role = 'admin' AND status = 'ACTIVE'");
        await notifications.NotifyManyAsync(
            admins,
            new NotificationRequest(
                "COURSE",
                "A lecturer asks for a class",
                $"{course.LecturerName} needs a new class in {course.Title}: {input.Name.Trim()}",
                $"/admin/courses/{course.SubjectId}",
                "COURSE",
                course.Id
            )
        );
        return StatusCode(201, new { message = "The admins got your request." });
    }
}
