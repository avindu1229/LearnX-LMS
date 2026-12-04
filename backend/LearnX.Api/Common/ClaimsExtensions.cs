using System.Security.Claims;

namespace LearnX.Api.Common;

public static class ClaimsExtensions
{
    /// <summary>The signed-in user's id. Only call this on endpoints that require sign-in.</summary>
    public static int GetUserId(this ClaimsPrincipal user) =>
        int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
