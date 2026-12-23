using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Identity;

/// <summary>What a lecturer fills in to apply. LearnX creates the lecturer ID, so it is not here.</summary>
public sealed record RegisterLecturerRequest(
    // About the person
    [Required, StringLength(100, MinimumLength = 2)] string FullName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, ValidPhone] string Phone,
    // About the teaching
    [Required, StringLength(150, MinimumLength = 2)] string Department,
    [StringLength(150)] string? Workplace,
    [
        Required,
        RegularExpression(
            "^(DIPLOMA|BACHELOR|MASTER|DOCTORATE|OTHER)$",
            ErrorMessage = "Choose your highest qualification."
        )
    ]
        string QualificationLevel,
    [Required, StringLength(200, MinimumLength = 2)] string Qualification,
    [Required, Range(0, 60, ErrorMessage = "Years of experience must be 0 to 60.")] int? YearsExperience,
    [
        Required,
        StringLength(1000, MinimumLength = 30, ErrorMessage = "Write 30 to 1000 characters about your teaching.")
    ]
        string AboutTeaching,
    [
        StringLength(300),
        RegularExpression("^(https?://.+)?$", ErrorMessage = "The link must start with http:// or https://")
    ]
        string? ProfileLink,
    [Required, StrongPassword] string Password
)
{
    /// <summary>The new account. It waits (PENDING) until an admin approves it.</summary>
    public NewLecturer ToNewLecturer() =>
        new()
        {
            FullName = FullName,
            Email = Email,
            Phone = Phone,
            Password = Password,
            Status = AccountStatus.Pending,
            Department = Department,
            Workplace = Workplace,
            QualificationLevel = QualificationLevel,
            Qualification = Qualification,
            YearsExperience = YearsExperience,
            AboutTeaching = AboutTeaching,
            ProfileLink = ProfileLink,
        };
}
