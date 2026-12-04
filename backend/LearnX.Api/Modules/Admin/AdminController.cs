using LearnX.Api.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace LearnX.Api.Modules.Admin;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Admin)]
public class AdminController(AdminRepository repo) : ControllerBase
{
    private static readonly string[] ApprovalFilters = ["pending", "approved", "rejected", "all"];

    [HttpGet("stats")]
    public Task<AdminStats> Stats() => repo.GetStatsAsync();

    [HttpGet("students")]
    public Task<List<StudentRow>> Students() => repo.ListStudentsAsync();

    [HttpGet("teachers")]
    public Task<List<TeacherRow>> Teachers() => repo.ListTeachersAsync();

    [HttpGet("teacher-approvals")]
    public async Task<ActionResult<List<ApprovalRow>>> Approvals([FromQuery] string status = "pending")
    {
        if (!ApprovalFilters.Contains(status))
        {
            return BadRequest(new { message = "Status must be pending, approved, rejected or all." });
        }
        return await repo.ListApprovalsAsync(status);
    }

    [HttpPost("teacher-approvals/{id:int}/approve")]
    public Task<IActionResult> Approve(int id, [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] ReviewRequest? request = null) => Review(id, true, request);

    [HttpPost("teacher-approvals/{id:int}/reject")]
    public Task<IActionResult> Reject(int id, [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] ReviewRequest? request = null) => Review(id, false, request);

    private async Task<IActionResult> Review(int id, bool approve, ReviewRequest? request)
    {
        var done = await repo.ReviewAsync(id, approve, User.GetUserId(), request?.Note);
        return done ? NoContent() : NotFound(new { message = "No pending request with that id." });
    }
}
