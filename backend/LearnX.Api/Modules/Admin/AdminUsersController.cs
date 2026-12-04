using System.ComponentModel.DataAnnotations;
using LearnX.Api.Common;
using LearnX.Api.Modules.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace LearnX.Api.Modules.Admin;

public class CreateStaffRequest
{
    [Required, StringLength(100)] public string FullName { get; set; } = "";
    [Required, EmailAddress, StringLength(254)] public string Email { get; set; } = "";
    [Required, StringLength(128, MinimumLength = 8)] public string Password { get; set; } = "";
    [Required, RegularExpression("^(teacher|admin)$", ErrorMessage = "Role must be teacher or admin.")] public string Role { get; set; } = "";
}

[ApiController]
[Route("api/users")]
[Authorize(Roles = Roles.Admin)]
public class AdminUsersController(UserRepository users, IPasswordHasher<User> hasher) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<UserDto>> List() => (await users.ListAsync()).Select(UserDto.From);

    [HttpPost]
    public async Task<ActionResult<UserDto>> CreateStaff(CreateStaffRequest request)
    {
        var hash = hasher.HashPassword(null!, request.Password);
        var user = await users.CreateAsync(request.Role, request.FullName, request.Email, hash, Statuses.Active);
        if (user is null)
        {
            return Conflict(new { message = "An account with this email already exists." });
        }
        return StatusCode(StatusCodes.Status201Created, UserDto.From(user));
    }
}
