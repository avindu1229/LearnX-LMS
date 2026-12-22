using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Identity;

/// <summary>What a super admin fills in for a new admin account.</summary>
public sealed record CreateAdminRequest(
    [Required, StringLength(100, MinimumLength = 2)] string FullName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StrongPassword] string TemporaryPassword
);
