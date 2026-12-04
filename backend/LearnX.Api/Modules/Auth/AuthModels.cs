using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Auth;

public record User(int Id, string FullName, string Email, string PasswordHash, string Role, string Status);

/// <summary>What the API returns about a user. It never includes the password hash.</summary>
public record UserDto(int Id, string FullName, string Email, string Role, string Status)
{
    public static UserDto From(User user) => new(user.Id, user.FullName, user.Email, user.Role, user.Status);
}

public class RegisterRequest
{
    [Required, StringLength(100)] public string FullName { get; set; } = "";
    [Required, EmailAddress, StringLength(254)] public string Email { get; set; } = "";
    [Required, StringLength(128, MinimumLength = 8)] public string Password { get; set; } = "";
    [RegularExpression("^(student|teacher)$", ErrorMessage = "Role must be student or teacher.")] public string Role { get; set; } = "student";
    /// <summary>Required when Role is teacher.</summary>
    [StringLength(100)] public string? Subject { get; set; }
    /// <summary>Required when Role is teacher.</summary>
    [StringLength(200)] public string? Qualification { get; set; }
}

public class LoginRequest
{
    [Required, StringLength(254)] public string Email { get; set; } = "";
    [Required, StringLength(128)] public string Password { get; set; } = "";
}
