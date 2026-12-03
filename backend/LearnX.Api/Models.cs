using System.ComponentModel.DataAnnotations;

namespace LearnX.Api;

public static class Roles
{
    public const string Student = "student";
    public const string Teacher = "teacher";
    public const string Admin = "admin";
}

public record User(int Id, string FullName, string Email, string PasswordHash, string Role);

// What the API returns. It never includes the password hash.
public record UserDto(int Id, string FullName, string Email, string Role)
{
    public static UserDto From(User user) => new(user.Id, user.FullName, user.Email, user.Role);
}

public record RegisterRequest(
    [Required, StringLength(100)] string FullName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(128, MinimumLength = 8)] string Password);

public record LoginRequest(
    [Required, StringLength(254)] string Email,
    [Required, StringLength(128)] string Password);

public record CreateStaffRequest(
    [Required, StringLength(100)] string FullName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(128, MinimumLength = 8)] string Password,
    [Required, RegularExpression("^(teacher|admin)$", ErrorMessage = "Role must be teacher or admin.")] string Role);
