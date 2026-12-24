using System.Security.Claims;

namespace LearnX.Api.Modules.Courses;

/// <summary>Finds a material only if this user may see it.</summary>
public sealed class MaterialAccess(MaterialStore materialStore, TopicAccess topicAccess)
{
    /// <summary>Loads a material the caller may see; students: only PUBLISHED, in a month that is open for them.</summary>
    public async Task<MaterialRow?> LoadForViewAsync(int id, ClaimsPrincipal user)
    {
        var me = user.GetUserId();
        var student = user.IsInRole(Roles.Student);
        var row = await materialStore.LoadAsync(id, student ? me : null);
        if (row is null || !await topicAccess.CanOpenAsync(row.TopicId, me, user.GetRole()))
            return null;
        if (student && row.Status != "PUBLISHED")
            return null;
        return row;
    }
}
