using System.Security.Claims;

namespace LearnX.Api.Modules.Courses;

/// <summary>Who may see a flashcard set.</summary>
public sealed class FlashcardAccess(TopicAccess topicAccess)
{
    /// <summary>The set owner; or anyone who can open the topic when the set is SHARED (students only once PUBLISHED).</summary>
    public async Task<bool> CanSeeAsync(FlashcardSetRow set, ClaimsPrincipal user)
    {
        var me = user.GetUserId();
        if (set.OwnerId == me)
            return true;
        if (set.Visibility != "SHARED" || !await topicAccess.CanOpenAsync(set.TopicId, me, user.GetRole()))
            return false;
        return user.IsInRole(Roles.Lecturer) || set.Status == "PUBLISHED";
    }
}
