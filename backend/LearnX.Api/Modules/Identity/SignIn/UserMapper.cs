namespace LearnX.Api.Modules.Identity;

/// <summary>Turns a user row into the safe user data for the browser (without the password hash).</summary>
public static class UserMapper
{
    /// <summary>Leaves out private fields such as the password hash.</summary>
    public static UserDto ToDto(UserRow u) =>
        new(
            u.Id, u.FullName, u.Email, u.Role, u.Status,
            TemporaryPasswordRule.MustChangeFirst(u.Role, u.MustChangePassword),
            u.MustChangePassword, u.IsSuperAdmin
        );
}
