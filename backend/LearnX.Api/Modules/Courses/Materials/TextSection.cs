namespace LearnX.Api.Modules.Courses;

/// <summary>One searchable piece of a material (about one page or ~1 500 characters).</summary>
public sealed record TextSection(int? PageNumber, string Text);
