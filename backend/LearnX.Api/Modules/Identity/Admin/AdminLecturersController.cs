using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Identity;

/// <summary>Create lecturers, and approve or reject lecturers who signed up.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Admin)]
public sealed class AdminLecturersController(
    UserStore userStore, LecturerCreator lecturerCreator, IActivityLogger activity,
    AccountReviewStore accountReviewStore, IdentityEmails emails
) : ControllerBase
{
    /// <summary>
    /// The admin creates a lecturer account and gives the lecturer the email and temporary password.
    /// The lecturer must change that password at first sign-in.
    /// </summary>
    [HttpPost("lecturers")]
    public async Task<IActionResult> CreateLecturer(CreateLecturerRequest request)
    {
        if (await userStore.EmailExistsAsync(request.Email))
            return this.Error(409, "This email is already registered.");
        if (await userStore.LecturerNumberExistsAsync(request.LecturerNumber))
            return this.Error(409, "This lecturer number is already registered.");

        var adminId = User.GetUserId();
        var id = await lecturerCreator.CreateLecturerAsync(
            request.FullName,
            request.Email,
            request.TemporaryPassword,
            request.LecturerNumber,
            request.Department,
            request.Qualification,
            AccountStatus.Active,
            mustChangePassword: true,
            approvedBy: adminId
        );
        if (id is null)
            return this.Error(409, "This email or lecturer number is already registered.");

        await activity.LogAsync(id, ActivityTypes.AccountCreated, "Lecturer account created by admin", adminId);
        return StatusCode(201, await userStore.GetProfileAsync(id.Value));
    }

    /// <summary>GET the lecturers who wait for approval.</summary>
    [HttpGet("lecturers/pending")]
    public async Task<IActionResult> PendingLecturers() => Ok(await accountReviewStore.GetPendingLecturersAsync());

    /// <summary>Approves a lecturer, so they can sign in. A rejected lecturer can still be approved later.</summary>
    [HttpPost("lecturers/{id:int}/approve")]
    public Task<IActionResult> Approve(int id, ReviewLecturerRequest request) => Review(id, true, request.Reason);

    /// <summary>Rejects a lecturer. The reason is needed, because the lecturer gets it by email.</summary>
    [HttpPost("lecturers/{id:int}/reject")]
    public async Task<IActionResult> Reject(int id, ReviewLecturerRequest request) =>
        string.IsNullOrWhiteSpace(request.Reason)
            ? this.Error(400, "Write a reason. The lecturer will get it by email.")
            : await Review(id, false, request.Reason);

    /// <summary>The shared steps of approve and reject.</summary>
    private async Task<IActionResult> Review(int id, bool approve, string? reason)
    {
        var profile = await userStore.GetProfileAsync(id);
        if (profile is null || profile.Role != Roles.Lecturer)
            return NotFound();
        var canReview =
            profile.ApprovalStatus == ApprovalStatus.Pending
            || (approve && profile.ApprovalStatus == ApprovalStatus.Rejected);
        if (!canReview)
            return this.Error(409, "This application was already reviewed.");

        reason = TextInput.Clean(reason);
        var adminId = User.GetUserId();
        await accountReviewStore.ReviewLecturerAsync(id, approve, reason, adminId);
        await activity.LogAsync(
            id,
            approve ? ActivityTypes.LecturerApproved : ActivityTypes.LecturerRejected,
            reason,
            adminId
        );
        if (approve)
            await emails.SendApprovedAsync(profile.Email, profile.FullName);
        else
            await emails.SendRejectedAsync(profile.Email, profile.FullName, reason!);
        return Ok(await userStore.GetProfileAsync(id));
    }
}
