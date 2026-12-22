using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Identity;

/// <summary>What an admin fills in for a new lecturer account. LearnX creates the lecturer ID.</summary>
public sealed record CreateLecturerRequest(
    [Required, StringLength(100, MinimumLength = 2)] string FullName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, ValidPhone] string Phone,
    [Required, StringLength(150, MinimumLength = 2)] string Department,
    [StringLength(200)] string? Qualification,
    [Required, StrongPassword] string TemporaryPassword
);
