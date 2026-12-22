using LearnX.Api.Common.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LearnX.Api.Modules.Dashboard;

/// <summary>
/// One call per role that fills the dashboard cards with real numbers.
/// A student sees only their own data and a lecturer only their own courses.
/// </summary>
[ApiController]
[Route("api/dashboard")]
[Authorize]
public sealed class DashboardController(
    StudentDashboard student, LecturerDashboard lecturer, AdminDashboard admin
) : ControllerBase
{
    /// <summary>Student home: level, streak, weekly goal, today's list and heatmap.</summary>
    [HttpGet("student")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Student() => Ok(await student.LoadAsync(User.GetUserId()));

    /// <summary>Lecturer home: students, marking work, class average and class activity.</summary>
    [HttpGet("lecturer")]
    [Authorize(Roles = Roles.Lecturer)]
    public async Task<IActionResult> Lecturer() => Ok(await lecturer.LoadAsync(User.GetUserId()));

    /// <summary>Admin home: things that need attention, sign-ins, live activity and system health.</summary>
    [HttpGet("admin")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Admin() => Ok(await admin.LoadAsync());
}
