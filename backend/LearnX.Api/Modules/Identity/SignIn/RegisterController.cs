using LearnX.Api.Common.Activity;
using Microsoft.AspNetCore.RateLimiting;

namespace LearnX.Api.Modules.Identity;

/// <summary>Sign up as a student or as a lecturer.</summary>
[ApiController]
[Route("api/auth")]
public sealed class RegisterController(
    IConfiguration config, UserStore userStore, AccountCreator accountCreator, IActivityLogger activity,
    LecturerCreator lecturerCreator
) : ControllerBase
{
    /// <summary>True when lecturers may sign up on their own (set in .env).</summary>
    private bool LecturerSelfRegistration => config.GetValue<bool>("Features:LecturerSelfRegistration");

    /// <summary>Public settings the sign-up pages need.</summary>
    [HttpGet("config")]
    [AllowAnonymous]
    public object GetConfig() => new { lecturerSelfRegistration = LecturerSelfRegistration };

    /// <summary>Creates a student account.</summary>
    [HttpPost("register/student")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> RegisterStudent(RegisterStudentRequest request)
    {
        if (await userStore.EmailExistsAsync(request.Email))
            return this.Error(409, "This email is already registered.");
        var created = await accountCreator.CreateStudentAsync(request);
        if (created is null)
            return this.Error(409, "This email is already registered.");

        var (id, studentNumber) = created.Value;
        await activity.LogAsync(id, ActivityTypes.AccountCreated, $"Student account registered ({studentNumber})");
        return StatusCode(201, new { message = "Account created. You can sign in now.", studentNumber });
    }

    /// <summary>
    /// Lecturer self-registration (account starts PENDING until an admin approves it).
    /// Turned off by default: the team decided admins create lecturer accounts.
    /// Set Features__LecturerSelfRegistration=true to turn it on.
    /// </summary>
    [HttpPost("register/lecturer")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> RegisterLecturer(RegisterLecturerRequest request)
    {
        if (!LecturerSelfRegistration)
            return NotFound();
        if (await userStore.EmailExistsAsync(request.Email))
            return this.Error(409, "This email is already registered.");
        if (await userStore.LecturerNumberExistsAsync(request.LecturerNumber))
            return this.Error(409, "This lecturer number is already registered.");

        var id = await lecturerCreator.CreateLecturerAsync(
            request.FullName,
            request.Email,
            request.Password,
            request.LecturerNumber,
            request.Department,
            request.Qualification,
            AccountStatus.Pending,
            mustChangePassword: false,
            approvedBy: null
        );
        if (id is null)
            return this.Error(409, "This email or lecturer number is already registered.");

        await activity.LogAsync(id, ActivityTypes.AccountCreated, "Lecturer registered; waiting for admin approval");
        return StatusCode(201, new { message = "Application sent. You can sign in after an admin approves it." });
    }
}
