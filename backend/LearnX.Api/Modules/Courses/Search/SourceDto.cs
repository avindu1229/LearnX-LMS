namespace LearnX.Api.Modules.Courses;

/// <summary>A piece of course material that matched a question, shown to the student as a source.
/// Old chats were saved without a CourseId.</summary>
public sealed record SourceDto(int MaterialId, string MaterialTitle, int SectionId, int? PageNumber, string Snippet, int? CourseId = null);
