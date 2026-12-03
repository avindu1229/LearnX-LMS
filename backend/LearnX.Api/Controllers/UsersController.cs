using LearnX.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace LearnX.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Roles = Roles.Admin)]
public class UsersController(UserStore users, IPasswordHasher<User> hasher) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<UserDto>> List() => (await users.ListAsync()).Select(UserDto.From);

    [HttpPost]
    public async Task<ActionResult<UserDto>> CreateStaff(CreateStaffRequest request)
    {
        var hash = hasher.HashPassword(null!, request.Password);
        var user = await users.CreateAsync(request.FullName, request.Email, hash, request.Role);
        return user is null
            ? Conflict(new { message = "An account with this email already exists." })
            : StatusCode(StatusCodes.Status201Created, UserDto.From(user));
    }
}
