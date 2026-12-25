namespace LearnX.Api.Modules.Courses;

/// <summary>One text section of a material that matched a search.</summary>
public sealed class SearchHit
{
    public int SectionId { get; init; }
    public int CourseId { get; init; }
    public int MaterialId { get; init; }
    public string MaterialTitle { get; init; } = "";
    public int? PageNumber { get; init; }
    public string SectionText { get; init; } = "";
}
