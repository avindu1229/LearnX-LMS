using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Identity;

// What the browser sends for sign-in, sign-up and passwords.

public sealed record LoginRequest(
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(200)] string Password
);

/// <summary>Student sign-up. The student number is created by the system (see 101_student_number_auto.sql).</summary>
public sealed record RegisterStudentRequest(
    [Required, StringLength(100, MinimumLength = 2)] string FullName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [StringLength(150)] string? Institution,
    [Required, StrongPassword] string Password,
    [RegularExpression("^(EN|SI|BI)$", ErrorMessage = "Language must be EN, SI or BI.")]
        string? PreferredLanguage = null
);

/// <summary>What a lecturer fills in to sign up.</summary>
public sealed record RegisterLecturerRequest(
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
    [Required, StrongPassword] string Password
);

/// <summary>The old and the new password.</summary>
public sealed record ChangePasswordRequest(
    [Required, StringLength(200)] string CurrentPassword,
    [Required, StrongPassword] string NewPassword
);

/// <summary>The email that gets the reset link.</summary>
public sealed record ForgotPasswordRequest([Required, EmailAddress, StringLength(254)] string Email);

/// <summary>The code from the email and the new password.</summary>
public sealed record ResetPasswordRequest(
    [Required, StringLength(100)] string Token,
    [Required, StrongPassword] string NewPassword
);
