using System.Security.Claims;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Finds an attempt only if it belongs to this student.</summary>
public sealed class AttemptAccess(AssessmentStore assessmentStore)
{
    /// <summary>The attempt only if it belongs to the signed-in student (otherwise null → 404).</summary>
    public async Task<AttemptRow?> OwnAttemptAsync(int attemptId, ClaimsPrincipal user)
    {
        var a = await assessmentStore.AttemptAsync(attemptId);
        return a is not null && a.StudentId == user.GetUserId() ? a : null;
    }
}
