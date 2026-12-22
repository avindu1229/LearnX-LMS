using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Notifications;

namespace LearnX.Api.Modules.Courses;

/// <summary>Students in a course: list them, and an admin can add or remove one.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class CourseStudentsController(
    CourseAccess access, CourseStudentStore courseStudentStore, NpgsqlDataSource db,
    IEnrollmentService enrollments, CourseStore courseStore, INotificationService notifications,
    IActivityLogger activity
) : ControllerBase
{
    /// <summary>Students in a course. Only the course's lecturer or an admin. No emails (not needed here).</summary>
    [HttpGet("courses/{courseId:int}/students")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Students(int courseId, [FromQuery] string? search, [FromQuery] PageQuery paging)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        return Ok(await courseStudentStore.StudentsAsync(courseId, search, paging));
    }

    /// <summary>Admin adds a student to a course by hand (testing, scholarships). Source ADMIN.</summary>
    [HttpPost("admin/enrollments")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Enroll(EnrollInput input)
    {
        await using var conn = await db.OpenConnectionAsync();
        var ok = await conn.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS (SELECT 1 FROM users WHERE id = @StudentId AND role = 'student' AND status = 'ACTIVE')
               AND EXISTS (SELECT 1 FROM courses WHERE id = @CourseId)
            """,
            input
        );
        if (!ok)
            return this.Error(400, "Choose an active student and an existing course.");
        await enrollments.ActivateAsync(input.StudentId, input.CourseId, "ADMIN");
        var course = (await courseStore.CourseAsync(input.CourseId))!;
        await notifications.NotifyAsync(
            input.StudentId,
            new NotificationRequest(
                "COURSE", "You were added to a course", $"You can now open {course.Title}.",
                $"/courses/{course.Id}", "COURSE", course.Id
            )
        );
        await activity.LogAsync(
            input.StudentId, "ENROLLED_BY_ADMIN", $"Added to {course.CourseCode}", User.GetUserId()
        );
        return StatusCode(201, new { message = "Student enrolled." });
    }

    /// <summary>Takes a student out of the course.</summary>
    [HttpDelete("admin/enrollments/{studentId:int}/{courseId:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Unenroll(int studentId, int courseId)
    {
        await enrollments.CancelAsync(studentId, courseId);
        await activity.LogAsync(studentId, "ENROLMENT_CANCELLED", $"Removed from course {courseId}", User.GetUserId());
        return NoContent();
    }
}
