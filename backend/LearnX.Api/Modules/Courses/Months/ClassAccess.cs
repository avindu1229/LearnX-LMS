using System.Security.Claims;

namespace LearnX.Api.Modules.Courses;

/// <summary>Who may look at the months of a class. Looking is not opening: the lessons of a closed month stay closed.</summary>
public sealed class ClassAccess(CourseAccess access, NpgsqlDataSource db)
{
    /// <summary>A student may look at every published course, to choose what to buy. Others need the course itself.</summary>
    public async Task<bool> CanLookAsync(int courseId, ClaimsPrincipal user)
    {
        if (!user.IsInRole(Roles.Student))
            return await access.CanViewCourseAsync(courseId, user.GetUserId(), user.GetRole());
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS (SELECT 1 FROM courses WHERE id = @courseId AND status = 'PUBLISHED'
                AND hidden_reason IS NULL)
            """,
            new { courseId }
        );
    }
}
