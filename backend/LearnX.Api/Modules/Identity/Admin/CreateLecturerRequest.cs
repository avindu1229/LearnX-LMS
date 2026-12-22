using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Identity;

/// <summary>What an admin fills in for a new lecturer account.</summary>
public sealed record CreateLecturerRequest(
    [Required, StringLength(100, MinimumLength = 2)] string FullName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [
        Required,
        StringLength(30, MinimumLength = 3),
        RegularExpression(
            "^[A-Za-z0-9/_-]+$",
            ErrorMessage = "Lecturer number may contain letters, numbers, / _ and - only."
        )
    ]
        string LecturerNumber,
    [Required, StringLength(150, MinimumLength = 2)] string Department,
    [StringLength(200)] string? Qualification,
    [Required, StrongPassword] string TemporaryPassword
);
