using LearnX.Api.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LearnX.Api.Modules.Teacher;

[ApiController]
[Route("api/teacher")]
[Authorize(Roles = Roles.Teacher)]
public class TeacherController(TeacherRepository repo) : ControllerBase
{
    [HttpGet("dashboard")]
    public Task<TeacherDashboard> Dashboard() => repo.GetDashboardAsync(User.GetUserId());

    [HttpGet("courses")]
    public Task<List<TeacherCourse>> Courses() => repo.ListCoursesAsync(User.GetUserId());

    [HttpGet("students")]
    public Task<List<TeacherStudent>> Students() => repo.ListStudentsAsync(User.GetUserId());

    [HttpGet("enrolment-requests")]
    public Task<List<EnrolmentRequest>> Requests() => repo.ListPendingRequestsAsync(User.GetUserId());

    [HttpPost("enrolment-requests/{id:int}/approve")]
    public Task<IActionResult> Approve(int id) => Decide(id, true);

    [HttpPost("enrolment-requests/{id:int}/reject")]
    public Task<IActionResult> Reject(int id) => Decide(id, false);

    private async Task<IActionResult> Decide(int id, bool approve) =>
        await repo.DecideAsync(id, User.GetUserId(), approve)
            ? NoContent()
            : NotFound(new { message = "No pending request with that id for your courses." });
}
