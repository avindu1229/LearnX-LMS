namespace LearnX.Api.Modules.Courses;

/// <summary>The usual classes of a lecturer. The database saves the short word, people see the name.</summary>
public static class ClassNames
{
    public static readonly IReadOnlyDictionary<string, string> All = new Dictionary<string, string>
    {
        ["MAIN"] = "Theory class",
        ["REVISION"] = "Revision class",
        ["PAPER"] = "Paper class",
    };
}
