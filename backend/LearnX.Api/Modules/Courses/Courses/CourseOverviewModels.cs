namespace LearnX.Api.Modules.Courses;

// What the admin sees at the top of the courses page.

/// <summary>How many courses there are, and how many students learn in them.</summary>
public sealed class CourseTotals
{
    public int Published { get; init; }
    public int Draft { get; init; }
    public int Hidden { get; init; }
    public int Learners { get; init; }
}

/// <summary>A published course with a possible problem.</summary>
public sealed class CourseToCheck
{
    public int CourseId { get; init; }
    public string Title { get; init; } = "";
    public string LecturerName { get; init; } = "";
    public int EmptyTopics { get; init; }
    public int StudentCount { get; init; }
}

/// <summary>The numbers and the courses that need a look.</summary>
public sealed record CourseOverview(CourseTotals Totals, IReadOnlyList<CourseToCheck> NeedsLook);
