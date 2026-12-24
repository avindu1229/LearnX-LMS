using System.Text.RegularExpressions;
using LearnX.Api.Common.Ai;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// "AI tutor": answers like a friendly teacher. It knows the lessons that the student has, uses the lecturer's
/// notes when they fit the question, and may also explain things that are not in the notes.
/// </summary>
public sealed partial class TutorAnswerService(
    IAiService ai, CourseSearch courseSearch, StudentLessons studentLessons, NpgsqlDataSource db
)
{
    /// <summary>Answers a question. The sources are the notes that the AI really used.</summary>
    public async Task<(string Answer, List<SourceDto> Sources)> AnswerAsTutorAsync(
        int me, string role, int? courseId, string lang, string history, string question
    )
    {
        var isStudent = role == Roles.Student;
        var context = isStudent ? await studentLessons.DescribeAsync(me, courseId)
            : courseId is int id ? await CourseTitleAsync(id)
            : "";
        // A student searches in all open lessons. A lecturer must choose a course first.
        var canSearch = isStudent || courseId is not null;
        var hits = canSearch ? await courseSearch.SearchAsync(courseId, question, null, isStudent ? me : null, 3) : [];

        var request = new AiRequest(
            AiFeature.Tutor,
            AiPrompts.Tutor(lang),
            $"{context}{history}Question: {question}",
            hits.Count > 0 ? SearchHitText.Numbered(hits) : null,
            MaxOutputTokens: 800
        );
        var result = await ai.RunAsync(me, role, request);
        return (result.Text, hits.Take(LastNote(result.Text)).Select(SearchHitText.ToSource).ToList());
    }

    /// <summary>
    /// The highest note number in the answer: 2 for "... [1] ... [2]", and 0 when no note is named.
    /// We show the notes up to this number, so the numbers in the answer and in the list are the same.
    /// </summary>
    public static int LastNote(string answer) =>
        NoteNumber().Matches(answer).Select(match => int.Parse(match.Groups[1].Value)).DefaultIfEmpty(0).Max();

    /// <summary>For a lecturer: only the title of the course.</summary>
    private async Task<string> CourseTitleAsync(int courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var title = await conn.ExecuteScalarAsync<string>("SELECT title FROM courses WHERE id = @courseId", new { courseId });
        return $"The question is about the course \"{title}\".\n";
    }

    /// <summary>Finds a note number: [1], [2] or [3].</summary>
    [GeneratedRegex(@"\[([1-3])\]")]
    private static partial Regex NoteNumber();
}
