using LearnX.Api.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LearnX.Api.Modules.Student;

[ApiController]
[Route("api/student")]
[Authorize(Roles = Roles.Student)]
public class StudentController(StudentRepository repo) : ControllerBase
{
    [HttpGet("dashboard")]
    public Task<StudentDashboard> Dashboard() => repo.GetDashboardAsync(User.GetUserId());

    [HttpGet("courses")]
    public Task<List<StudentCourse>> Courses() => repo.ListCoursesAsync(User.GetUserId());

    [HttpPost("courses/{id:int}/enrol")]
    public async Task<IActionResult> Enrol(int id)
    {
        switch (await repo.RequestEnrolmentAsync(id, User.GetUserId()))
        {
            case StudentRepository.EnrolResult.CourseNotFound:
                return NotFound(new { message = "Course not found." });
            case StudentRepository.EnrolResult.AlreadyRequested:
                return Conflict(new { message = "You have already asked to join this course." });
            default:
                return StatusCode(StatusCodes.Status201Created, new { message = "Request sent. The teacher will review it." });
        }
    }
}
